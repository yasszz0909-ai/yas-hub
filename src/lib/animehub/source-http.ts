import { SOURCE_MIN_DELAY_MS } from "./config";

export class SourceRequestError extends Error {
  status: number | null;
  retryAfterMs: number | null;
  url: string;

  constructor(message: string, url: string, status: number | null = null, retryAfterMs: number | null = null) {
    super(message);
    this.name = "SourceRequestError";
    this.url = url;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

/** The source was reachable, but no candidate stream could be proven playable. */
export class NoPlayableStreamError extends SourceRequestError {
  constructor(message: string, url: string) {
    super(message, url);
    this.name = "NoPlayableStreamError";
  }
}

function retryAfterMs(value: string | null): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(value);
  if (!Number.isNaN(date)) return Math.max(0, date - Date.now());
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class SourceHttpClient {
  private readonly minDelayMs: number;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(minDelayMs = SOURCE_MIN_DELAY_MS) {
    this.minDelayMs = minDelayMs;
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  async requestText(
    url: string,
    init: RequestInit = {},
    options: { maxAttempts?: number; timeoutMs?: number; allowEmpty?: boolean } = {}
  ): Promise<string> {
    const maxAttempts = options.maxAttempts ?? 3;
    let attempt = 0;
    let lastError: unknown;

    while (attempt < maxAttempts) {
      attempt += 1;
      try {
        return await this.enqueue(async () => {
          await sleep(this.minDelayMs);
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 20_000);
          try {
            const response = await fetch(url, {
              ...init,
              signal: controller.signal,
              redirect: "follow",
              headers: {
                "user-agent":
                  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
                accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
                ...(init.headers ?? {}),
              },
            });
            if (!response.ok) {
              throw new SourceRequestError(
                `Permintaan sumber gagal (${response.status})`,
                url,
                response.status,
                retryAfterMs(response.headers.get("retry-after"))
              );
            }
            const text = await response.text();
            if (!options.allowEmpty && !text.trim()) {
              throw new SourceRequestError("Respons sumber kosong", url, response.status);
            }
            return text;
          } finally {
            clearTimeout(timer);
          }
        });
      } catch (error) {
        lastError = error;
        const retryable =
          !(error instanceof SourceRequestError) ||
          error.status === 429 ||
          error.status === null ||
          (error.status !== null && error.status >= 500);
        if (!retryable || attempt >= maxAttempts) break;

        const serverWait =
          error instanceof SourceRequestError && error.retryAfterMs !== null
            ? Math.min(error.retryAfterMs, 30_000)
            : 1000 * 2 ** (attempt - 1);
        await sleep(serverWait);
      }
    }

    throw lastError instanceof Error ? lastError : new Error("Permintaan sumber gagal");
  }

  async requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
    const text = await this.requestText(url, init);
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new SourceRequestError("Respons sumber bukan JSON", url);
    }
  }

  async requestForm(url: string, form: Record<string, string>): Promise<string> {
    return this.requestText(
      url,
      {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
          "x-requested-with": "XMLHttpRequest",
        },
        body: new URLSearchParams(form),
      },
      { maxAttempts: 2 }
    );
  }
}

export interface MediaProbeResult {
  bytesVerified: number;
  contentType: string | null;
  finalUrl: string;
}

function looksLikeVideo(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  // ISO BMFF (MP4/M4V): bytes 4..7 are "ftyp".
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return true;
  }
  // WebM/Matroska.
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return true;
  }
  return false;
}

/**
 * Proves the media URL actually serves video bytes. This only reads the first
 * chunk and cancels the body, so it cannot download a full episode.
 */
export async function probeMediaStream(
  url: string,
  headers: Record<string, string> = {}
): Promise<MediaProbeResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        range: "bytes=0-65535",
        ...headers,
      },
    });

    if (response.status !== 200 && response.status !== 206) {
      throw new SourceRequestError(
        `Media menjawab dengan status ${response.status}`,
        url,
        response.status
      );
    }

    const contentType = response.headers.get("content-type");
    if (contentType && /text\/html|application\/json/i.test(contentType)) {
      throw new SourceRequestError("Media mengembalikan halaman, bukan video", url, response.status);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new SourceRequestError("Media tidak memiliki body", url, response.status);
    }

    let firstChunk: Uint8Array | null = null;
    while (!firstChunk) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (chunk.value && chunk.value.length > 0) firstChunk = chunk.value;
    }
    await reader.cancel().catch(() => undefined);

    if (!firstChunk || firstChunk.length < 8) {
      throw new SourceRequestError("Media kosong atau terlalu pendek", url, response.status);
    }
    if (!looksLikeVideo(firstChunk)) {
      throw new SourceRequestError("Byte awal bukan video yang dikenal", url, response.status);
    }

    return {
      bytesVerified: firstChunk.length,
      contentType,
      finalUrl: response.url || url,
    };
  } catch (error) {
    if (error instanceof SourceRequestError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new SourceRequestError("Waktu pemeriksaan media habis", url, null);
    }
    throw new SourceRequestError(
      error instanceof Error ? error.message : "Pemeriksaan media gagal",
      url
    );
  } finally {
    clearTimeout(timer);
  }
}
