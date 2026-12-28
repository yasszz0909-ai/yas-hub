import * as cheerio from "cheerio";

export interface ResolvedPlaybackMedia {
  mediaUrl: string;
  mediaType: "mp4" | "hls";
  headers: Record<string, string>;
  server: string;
}

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function decodeHtmlScript(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\\u003d/gi, "=")
    .replace(/\\u0026/gi, "&")
    .replace(/\\u003c/gi, "<")
    .replace(/\\u003e/gi, ">")
    .replace(/\\\//g, "/");
}

function isDirectMediaUrl(url: string): boolean {
  return /\.(?:mp4|webm|m3u8)(?:[?#]|$)/i.test(url);
}

function mediaTypeFromUrl(url: string): "mp4" | "hls" {
  return /\.m3u8(?:[?#]|$)/i.test(url) ? "hls" : "mp4";
}

function qualityFromItag(itag: number): number {
  const table: Record<number, number> = {
    18: 360,
    22: 720,
    37: 1080,
    43: 360,
    44: 480,
    45: 720,
    46: 1080,
    59: 480,
    78: 480,
  };
  return table[itag] ?? itag;
}

function extractBloggerMedia(html: string): string | null {
  const decoded = decodeHtmlScript(html);
  const candidates = decoded.match(
    /https:\/\/[^"'\\\s<]+googlevideo\.com\/videoplayback[^"'\\\s<]*/g
  );
  if (!candidates?.length) return null;

  const unique = Array.from(new Set(candidates));
  unique.sort((a, b) => {
    const aItag = Number(a.match(/[?&]itag=(\d+)/)?.[1] ?? 0);
    const bItag = Number(b.match(/[?&]itag=(\d+)/)?.[1] ?? 0);
    return qualityFromItag(bItag) - qualityFromItag(aItag);
  });
  return unique[0] ?? null;
}

async function fetchText(
  url: string,
  headers: Record<string, string>
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": BROWSER_UA,
          Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
          ...headers,
        },
        redirect: "follow",
        cache: "no-store",
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) {
        throw new Error(`Embed merespons ${response.status}`);
      }
      return await response.text();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Embed tidak dapat dibaca");
}

/**
 * Re-resolve an embed using the current server's egress IP. Sources such as
 * Blogger sign their googlevideo URLs for the requesting IP, so a URL stored
 * by the collector cannot be used directly by YasHub.
 */
export async function resolveFreshPlaybackMedia(
  embedUrl: string,
  referer = "https://www.blogger.com/"
): Promise<ResolvedPlaybackMedia> {
  const host = new URL(embedUrl).hostname.toLowerCase();
  const baseHeaders: Record<string, string> = {
    "User-Agent": BROWSER_UA,
    referer,
  };

  if (isDirectMediaUrl(embedUrl)) {
    return {
      mediaUrl: embedUrl,
      mediaType: mediaTypeFromUrl(embedUrl),
      headers: baseHeaders,
      server: host,
    };
  }

  if (host.includes("blogger") || host.includes("blogspot")) {
    const html = await fetchText(embedUrl, {
      ...baseHeaders,
      referer: "https://www.blogger.com/",
    });
    const mediaUrl = extractBloggerMedia(html);
    if (!mediaUrl) throw new Error("URL video Blogger tidak ditemukan");
    return {
      mediaUrl,
      mediaType: "mp4",
      headers: {
        "User-Agent": BROWSER_UA,
        referer: "https://www.blogger.com/",
      },
      server: "blogger",
    };
  }

  if (
    host.includes("filedon") ||
    host.includes("uservideo") ||
    host.includes("userdrive") ||
    host.includes("samevideo")
  ) {
    const html = await fetchText(embedUrl, baseHeaders);
    const $ = cheerio.load(html);
    const dataPage = $("[data-page]").first().attr("data-page");
    if (dataPage) {
      try {
        const parsed = JSON.parse(dataPage) as { props?: { url?: unknown } };
        const mediaUrl =
          typeof parsed.props?.url === "string" ? parsed.props.url : "";
        if (mediaUrl) {
          return {
            mediaUrl,
            mediaType: mediaTypeFromUrl(mediaUrl),
            headers: baseHeaders,
            server: "filedon",
          };
        }
      } catch {
        // Fall through to the generic source scan below.
      }
    }
    const fallback = html.match(
      /https:\/\/[^"'\\\s<]+\.(?:mp4|m3u8)[^"'\\\s<]*/i
    )?.[0];
    if (fallback) {
      return {
        mediaUrl: fallback,
        mediaType: mediaTypeFromUrl(fallback),
        headers: baseHeaders,
        server: "filedon",
      };
    }
    throw new Error("URL video Filedon tidak ditemukan");
  }

  if (host.includes("desustream")) {
    const html = await fetchText(embedUrl, baseHeaders);
    const sources = html.match(/\{file:"(https?:[^"]+)"\}/g) ?? [];
    for (const source of sources) {
      const mediaUrl = source.match(/file:"([^"]+)"/)?.[1];
      if (mediaUrl) {
        return {
          mediaUrl,
          mediaType: mediaTypeFromUrl(mediaUrl),
          headers: baseHeaders,
          server: "desustream",
        };
      }
    }
    throw new Error("URL video desustream tidak ditemukan");
  }

  if (host.includes("mp4upload")) {
    const html = await fetchText(embedUrl, baseHeaders);
    const mediaUrl = html.match(
      /https:\/\/[^"'\\\s<]+\.mp4[^"'\\\s<]*/i
    )?.[0];
    if (mediaUrl) {
      return {
        mediaUrl,
        mediaType: "mp4",
        headers: baseHeaders,
        server: "mp4upload",
      };
    }
    throw new Error("URL video mp4upload tidak ditemukan");
  }

  throw new Error(`Host embed belum didukung: ${host}`);
}
