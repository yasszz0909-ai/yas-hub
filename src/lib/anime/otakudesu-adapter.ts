/**
 * Parser respons Otakudesu API (https://otakudesu-api.vercel.app).
 * Sumber ini non-resmi dan hanya dipakai sebagai streaming cadangan.
 */

type JsonRecord = Record<string, unknown>;

export interface OtakudesuSearchItem {
  title: string;
  slug: string;
  genres: string[];
  rating?: string;
}

export interface OtakudesuEpisode {
  episodeNumber: number;
  title: string;
  slug: string;
}

export interface OtakudesuDetail {
  title: string;
  genres: string[];
  episodes: OtakudesuEpisode[];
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

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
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
 * Judul hasil pencarian Otakudesu memakai akhiran "Subtitle Indonesia".
 * Akhiran itu bukan bagian judul dan mengganggu pencocokan judul katalog.
 */
function cleanTitle(title: string): string {
  return title
    .replace(/\s+subtitle\s+indonesia\s*$/i, "")
    .replace(/\s+sub\s+indo\s*$/i, "")
    .trim();
}

/**
 * Parser hasil pencarian Otakudesu.
 * Bentuk respons: data[] dengan field title, slug, genres, dan rating.
 */
export function parseOtakudesuSearchResults(json: unknown): OtakudesuSearchItem[] {
  const data = asRecord(json)?.data;
  if (!Array.isArray(data)) return [];

  const items: OtakudesuSearchItem[] = [];
  for (const raw of data) {
    const row = asRecord(raw);
    if (!row) continue;
    const title = asString(row.title);
    const slug = asString(row.slug);
    if (!title || !slug) continue;
    const rating = asString(row.rating);
    items.push({
      title: cleanTitle(title),
      slug,
      genres: asStringArray(row.genres),
      ...(rating ? { rating } : {}),
    });
  }
  return items;
}

/**
 * Parser detail Otakudesu: metadata keamanan dan daftar episode.
 * Nomor episode diambil dari episodeNumber, lalu judul, lalu urutan sebagai cadangan.
 */
export function parseOtakudesuDetail(json: unknown): OtakudesuDetail {
  const data = asRecord(asRecord(json)?.data);
  if (!data) return { title: "", genres: [], episodes: [] };

  const episodes: OtakudesuEpisode[] = [];
  if (Array.isArray(data.episodeList)) {
    for (const [index, raw] of data.episodeList.entries()) {
      const row = asRecord(raw);
      if (!row) continue;
      const title = asString(row.title) ?? "";
      const slug = asString(row.slug);
      if (!slug) continue;
      const episodeNumber =
        parseEpisodeNumber(row.episodeNumber) ?? episodeNumberFromTitle(title) ?? index + 1;
      episodes.push({ episodeNumber, title, slug });
    }
  }

  return {
    title: asString(data.title) ?? "",
    genres: asStringArray(data.genres),
    episodes,
  };
}

/**
 * Pilih episode yang diminta. Nomor 0/sentinel berarti episode pertama yang tersedia.
 */
export function selectOtakudesuEpisode(
  episodes: OtakudesuEpisode[],
  requestedEpisode: number
): OtakudesuEpisode | null {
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

function qualityRank(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const match = value.match(/(\d{3,4})/);
    if (match) return Number(match[1]);
  }
  return 0;
}

/**
 * Ambil URL iframe dari streamingUrls[]. Hanya URL http(s) yang diterima.
 * Server non-iframe (misalnya HLS) dilewati karena UI pemutar memakai iframe.
 * Bila ada beberapa kualitas, pilih iframe dengan kualitas tertinggi.
 */
export function extractOtakudesuStreamingUrl(json: unknown): string | null {
  const data = asRecord(asRecord(json)?.data);
  if (!data || !Array.isArray(data.streamingUrls)) return null;

  let best: { url: string; typeRank: number; quality: number } | null = null;
  for (const raw of data.streamingUrls) {
    const row = asRecord(raw);
    if (!row) continue;
    const url = asString(row.url);
    if (!url || !isHttpUrl(url)) continue;

    const type = (asString(row.type) ?? "").toLowerCase();
    if (type === "m3u8" || type === "hls" || type === "mp4") continue;
    const typeRank = type === "iframe" ? 2 : type === "embed" ? 1 : 0;
    const quality = qualityRank(row.quality);
    if (
      !best ||
      typeRank > best.typeRank ||
      (typeRank === best.typeRank && quality > best.quality)
    ) {
      best = { url, typeRank, quality };
    }
  }
  return best?.url ?? null;
}
