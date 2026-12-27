/**
 * Parser respons Wajik Anime API untuk sumber Oploverz.
 * Sumber ini non-resmi dan hanya dipakai sebagai streaming cadangan.
 */

type JsonRecord = Record<string, unknown>;

export interface OploverzSearchItem {
  title: string;
  slug: string;
}

export interface OploverzEpisode {
  episodeNumber: number;
  title: string;
  slug: string;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asRecord(value: unknown): JsonRecord | null {
  return isRecord(value) ? value : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function slugFromHref(href: string): string | null {
  const path = href.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  const segment = path.split("/").filter(Boolean).pop() ?? "";
  return /^[a-z0-9][a-z0-9-]*$/i.test(segment) ? segment : null;
}

function parseEpisodeNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value === "string") {
    const match = value.trim().match(/^(\d{1,4})$/);
    if (match) {
      const parsed = Number(match[1]);
      return parsed > 0 ? parsed : null;
    }
  }
  return null;
}

function episodeNumberFromTitle(title: string): number | null {
  const match = title.match(/\b(?:episode|eps?|e)\s*[-._]?\s*(\d{1,4})\b/i);
  if (!match) return null;
  const parsed = Number(match[1]);
  return parsed > 0 ? parsed : null;
}

/**
 * Parser hasil pencarian Oploverz.
 * Bentuk respons: data.animeList[] dengan field title dan slug.
 */
export function parseOploverzSearchResults(json: unknown): OploverzSearchItem[] {
  const data = asRecord(asRecord(json)?.data);
  const list = data?.animeList;
  if (!Array.isArray(list)) return [];

  const items: OploverzSearchItem[] = [];
  for (const raw of list) {
    const row = asRecord(raw);
    if (!row) continue;
    const title = asString(row.title);
    const slug = asString(row.slug) ?? (asString(row.href) ? slugFromHref(asString(row.href)!) : null);
    if (title && slug) {
      items.push({ title, slug });
    }
  }
  return items;
}

/**
 * Parser daftar episode dari respons detail Oploverz.
 * episodeList[].href berisi URL episode; slug episode diambil dari segmen terakhir.
 */
export function parseOploverzEpisodes(json: unknown): OploverzEpisode[] {
  const details = asRecord(asRecord(asRecord(json)?.data)?.details);
  const list = details?.episodeList;
  if (!Array.isArray(list)) return [];

  const episodes: OploverzEpisode[] = [];
  for (const [index, raw] of list.entries()) {
    const row = asRecord(raw);
    if (!row) continue;
    const title = asString(row.title) ?? "";
    const slug = asString(row.slug) ?? slugFromHref(asString(row.href) ?? "");
    if (!slug) continue;
    const episodeNumber =
      parseEpisodeNumber(row.episode) ?? episodeNumberFromTitle(title) ?? index + 1;
    episodes.push({ episodeNumber, title, slug });
  }
  return episodes;
}

/**
 * Pilih episode yang diminta. Nomor 0/sentinel berarti episode pertama yang tersedia.
 */
export function selectOploverzEpisode(
  episodes: OploverzEpisode[],
  requestedEpisode: number
): OploverzEpisode | null {
  if (episodes.length === 0) return null;
  if (!Number.isInteger(requestedEpisode) || requestedEpisode <= 0) {
    return episodes[0];
  }
  return episodes.find((episode) => episode.episodeNumber === requestedEpisode) ?? null;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Ambil URL embed dari respons episode Oploverz.
 * Hanya URL http(s) yang diterima; field unduhan tidak pernah dipakai.
 */
export function extractOploverzStreamingUrl(json: unknown): string | null {
  const details = asRecord(asRecord(asRecord(json)?.data)?.details);
  const streamingUrl = asString(details?.streamingUrl);
  if (streamingUrl && isHttpUrl(streamingUrl)) return streamingUrl;
  return null;
}
