/**
 * Antrean permintaan keluar agar batas laju API sumber tidak terlampaui.
 * - Maksimal `concurrency` permintaan berjalan bersamaan.
 * - Jeda minimum `minIntervalMs` antar awal permintaan.
 * - Retry terbatas dengan jeda eksponensial.
 */

export interface QueueOptions {
  concurrency?: number;
  minIntervalMs?: number;
}

export interface RetryOptions extends QueueOptions {
  retries?: number;
  baseDelayMs?: number;
  timeoutMs?: number;
}

export class RequestQueue {
  private readonly concurrency: number;
  private readonly minIntervalMs: number;
  private active = 0;
  private lastStartedAt = 0;
  private readonly waiting: Array<() => void> = [];

  constructor(options: QueueOptions = {}) {
    this.concurrency = Math.max(1, options.concurrency ?? 3);
    this.minIntervalMs = Math.max(0, options.minIntervalMs ?? 120);
  }

  private async acquire(): Promise<void> {
    if (this.active < this.concurrency) {
      this.active += 1;
      return;
    }
    await new Promise<void>((resolve) => this.waiting.push(resolve));
    this.active += 1;
  }

  private release(): void {
    this.active = Math.max(0, this.active - 1);
    const next = this.waiting.shift();
    if (next) next();
  }

  async schedule<T>(task: () => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      const wait = this.lastStartedAt + this.minIntervalMs - Date.now();
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      this.lastStartedAt = Date.now();
      return await task();
    } finally {
      this.release();
    }
  }
}

export const sourceRequestQueue = new RequestQueue({ concurrency: 3, minIntervalMs: 120 });

/**
 * Fetch melalui antrean dengan retry terbatas dan jeda eksponensial.
 * Melempar error terakhir bila semua percobaan gagal.
 */
export async function queuedFetch(
  url: string,
  init?: RequestInit,
  options: RetryOptions = {}
): Promise<Response> {
  const retries = Math.max(0, options.retries ?? 2);
  const baseDelayMs = Math.max(50, options.baseDelayMs ?? 250);
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await sourceRequestQueue.schedule(() =>
        fetch(url, {
          ...init,
          signal: init?.signal ?? AbortSignal.timeout(options.timeoutMs ?? 9000),
        })
      );
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) =>
          setTimeout(resolve, baseDelayMs * Math.pow(2, attempt))
        );
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Permintaan sumber gagal.");
}
