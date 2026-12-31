import { createDecipheriv, createHash } from "node:crypto";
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

/** Itag googlevideo yang membawa video + audio dalam satu file. */
const AUDIO_VIDEO_ITAGS = new Set([18, 22, 43, 44, 45, 59, 78]);

function hasAudioTrack(url: string): boolean {
  const itag = Number(url.match(/[?&]itag=(\d+)/)?.[1] ?? 0);
  if (!itag) return true;
  return AUDIO_VIDEO_ITAGS.has(itag);
}

function decodeEscapedUrl(value: string): string {
  return value
    .replace(/\\u002[fF]/g, "/")
    .replace(/\\\//g, "/")
    .replace(/&amp;/g, "&")
    .replace(/\\u0026/gi, "&")
    .trim();
}

function collectJsonMediaUrls(value: unknown, output: string[], depth = 0): void {
  if (depth > 8 || value === null || value === undefined) return;
  if (typeof value === "string") {
    if (/^https?:\/\//i.test(value)) output.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectJsonMediaUrls(item, output, depth + 1);
    return;
  }
  if (typeof value !== "object") return;
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    const normalizedKey = key.toLowerCase();
    if (
      typeof nested === "string" &&
      /^(url|file|src|source|video|videourl|stream|streamurl|hls|contenturl|playlist)$/.test(
        normalizedKey
      )
    ) {
      const candidate = decodeEscapedUrl(nested);
      if (/^https?:\/\//i.test(candidate)) output.push(candidate);
    } else {
      collectJsonMediaUrls(nested, output, depth + 1);
    }
  }
}

function extractGenericMedia(html: string, embedUrl: string): string | null {
  const decoded = decodeEscapedUrl(html);
  const candidates: string[] = [];
  const ignoredHost = new URL(embedUrl).hostname.toLowerCase();

  const add = (value: string | undefined) => {
    if (!value) return;
    const candidate = decodeEscapedUrl(value);
    if (!/^https?:\/\//i.test(candidate)) return;
    try {
      if (new URL(candidate).hostname.toLowerCase() === ignoredHost) return;
    } catch {
      return;
    }
    candidates.push(candidate);
  };

  for (const match of decoded.matchAll(
    /https?:\/\/[^"'\\\s<>]+googlevideo\.com\/videoplayback[^"'\\\s<>]*/gi
  )) {
    add(match[0]);
  }
  for (const match of decoded.matchAll(
    /https?:\/\/[^"'\\\s<>]+\.(?:m3u8|mp4)(?:\?[^"'\\\s<>]*)?/gi
  )) {
    add(match[0]);
  }

  const objectMatches = decoded.match(/\{[\s\S]{0,40000}\}/g) ?? [];
  for (const objectMatch of objectMatches.slice(0, 20)) {
    try {
      collectJsonMediaUrls(JSON.parse(objectMatch), candidates);
    } catch {
      // Not JSON, or larger than the bounded object window.
    }
  }

  const unique = Array.from(new Set(candidates));
  unique.sort((a, b) => {
    const score = (url: string) => {
      let value = 0;
      if (/\.m3u8(?:\?|$)/i.test(url) || /\/manifest\/|\/playlist\.m3u8/i.test(url)) value += 3;
      if (/\.mp4(?:\?|$)/i.test(url)) value += 2;
      if (/googlevideo\.com\/videoplayback/i.test(url)) value += hasAudioTrack(url) ? 1 : -2;
      return value;
    };
    return score(b) - score(a);
  });
  return unique[0] ?? null;
}

function extractBloggerMedia(html: string): string | null {
  const decoded = decodeHtmlScript(html);
  const candidates = decoded.match(
    /https:\/\/[^"'\\\s<]+googlevideo\.com\/videoplayback[^"'\\\s<]*/g
  );
  if (!candidates?.length) return null;

  const unique = Array.from(new Set(candidates));
  unique.sort((a, b) => {
    const aAudio = hasAudioTrack(a) ? 1 : 0;
    const bAudio = hasAudioTrack(b) ? 1 : 0;
    if (aAudio !== bAudio) return bAudio - aAudio;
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
interface AbyssMediaSource {
  label?: string;
  res_id?: number;
  size?: number;
  path?: string;
  url?: string;
  sub?: string;
}

interface AbyssMedia {
  mp4?: {
    sources?: AbyssMediaSource[];
    fristDatas?: Array<{ res_id?: number; size?: number; url?: string; partSize?: number }>;
  };
}

/**
 * Abyssplayer embeds a base64 JSON blob (`const datas = "..."`). Its `media`
 * field is AES-256-CTR encrypted with key/IV derived from the MD5 hex of
 * `${user_id}:${slug}:${md5_id}` (key = the 32 ASCII hex chars, IV = the first
 * 16 of them). Decrypted media lists mp4 sources whose `url` + `path` form a
 * playable file URL.
 */
function decodeAbyssMediaPayload(html: string): AbyssMedia | null {
  const match = html.match(/const\s+datas\s*=\s*"([A-Za-z0-9+/=]+)"/);
  if (!match?.[1]) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(match[1], "base64").toString("latin1")
    ) as { slug?: string; md5_id?: number | string; user_id?: number | string; media?: string };
    if (
      !payload.media ||
      payload.slug == null ||
      payload.md5_id == null ||
      payload.user_id == null
    ) {
      return null;
    }
    const digest = createHash("md5")
      .update(`${payload.user_id}:${payload.slug}:${payload.md5_id}`)
      .digest("hex");
    const decipher = createDecipheriv(
      "aes-256-ctr",
      Buffer.from(digest, "utf8"),
      Buffer.from(digest.slice(0, 16), "utf8")
    );
    const plain = Buffer.concat([
      decipher.update(Buffer.from(payload.media, "latin1")),
      decipher.final(),
    ]).toString("utf8");
    return JSON.parse(plain) as AbyssMedia;
  } catch {
    return null;
  }
}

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

  if (host.includes("desudrive")) {
    const pageHtml = await fetchText(embedUrl, baseHeaders);
    const iframeSrc = pageHtml.match(/<iframe[^>]+src=["']([^"']+)["']/i)?.[1];
    if (iframeSrc) {
      const innerUrl = iframeSrc.startsWith("//") ? `https:${iframeSrc}` : iframeSrc;
      const innerHtml = await fetchText(innerUrl, { ...baseHeaders, referer: embedUrl });
      const mediaUrl = extractGenericMedia(innerHtml, innerUrl);
      if (mediaUrl) {
        return {
          mediaUrl,
          mediaType: mediaTypeFromUrl(mediaUrl),
          headers: {
            "User-Agent": BROWSER_UA,
            referer: "https://yourupload.com/",
          },
          server: "yourupload",
        };
      }
    }
    throw new Error("URL video desudrive tidak ditemukan");
  }

  if (host.includes("abyssplayer")) {
    const html = await fetchText(embedUrl, baseHeaders);
    const media = decodeAbyssMediaPayload(html);
    if (!media) throw new Error("Data pemutar abyssplayer tidak dapat dibaca");
    const sources = [...(media.mp4?.sources ?? [])].sort(
      (a, b) =>
        Number(String(b.label ?? "").replace(/\D/g, "")) -
        Number(String(a.label ?? "").replace(/\D/g, ""))
    );
    for (const source of sources) {
      if (!source.url || !source.path) continue;
      const mediaUrl = `${source.url.replace(/\/+$/, "")}/${source.path.replace(/^\/+/, "")}`;
      return {
        mediaUrl,
        mediaType: "mp4",
        headers: {
          "User-Agent": BROWSER_UA,
          referer: "https://player.abyssplayer.com/",
        },
        server: "abyssplayer",
      };
    }
    const fallbackUrl = media.mp4?.fristDatas?.find((entry) => entry.url)?.url;
    if (fallbackUrl) {
      return {
        mediaUrl: fallbackUrl,
        mediaType: "mp4",
        headers: {
          "User-Agent": BROWSER_UA,
          referer: "https://player.abyssplayer.com/",
        },
        server: "abyssplayer",
      };
    }
    throw new Error("URL video abyssplayer tidak ditemukan");
  }

  if (host.includes("desustream")) {
    let html = "";
    let lastError: unknown;
    const hostCandidates = [embedUrl];
    for (const altHost of ["desustream.com", "v4.desustream.com"]) {
      const alt = new URL(embedUrl);
      alt.hostname = altHost;
      hostCandidates.push(alt.toString());
    }
    for (const candidateUrl of hostCandidates) {
      try {
        html = await fetchText(candidateUrl, baseHeaders);
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (!html) {
      throw lastError instanceof Error
        ? lastError
        : new Error("Embed desustream tidak dapat dibaca");
    }
    const decoded = decodeEscapedUrl(html);
    const candidates = [
      decoded.match(/<source[^>]+src=["']([^"']+)["']/i)?.[1],
      decoded.match(/\{file:"(https?:[^"]+)"\}/)?.[1],
      decoded.match(/https?:\/\/[^"'\s<>]+googlevideo\.com\/videoplayback[^"'\s<>]*/i)?.[0],
    ];
    for (const candidate of candidates) {
      if (!candidate) continue;
      const mediaUrl = decodeEscapedUrl(candidate);
      if (!/^https?:\/\//i.test(mediaUrl)) continue;
      return {
        mediaUrl,
        mediaType: mediaTypeFromUrl(mediaUrl),
        headers: baseHeaders,
        server: "desustream",
      };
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

  const html = await fetchText(embedUrl, baseHeaders);
  const genericMediaUrl = extractGenericMedia(html, embedUrl);
  if (genericMediaUrl) {
    return {
      mediaUrl: genericMediaUrl,
      mediaType: mediaTypeFromUrl(genericMediaUrl),
      headers: baseHeaders,
      server: host,
    };
  }

  throw new Error(`Host embed belum didukung: ${host}`);
}
