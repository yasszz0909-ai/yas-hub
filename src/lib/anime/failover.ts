/**
 * Fungsi pencocokan judul & failover streaming AnimeHub.
 * Normalisasi judul dan mencoba sumber non-YouTube secara berurutan dengan timeout.
 */

import { ANIME_STREAMING_SOURCES, ANIME_STREAMING_TIMEOUT_PER_SOURCE_MS, ANIME_STREAMING_TIMEOUT_TOTAL_MS } from "./sources.config";

export type AnimeStreamingSourceId =
  | "sankavollereii"
  | "sansekai"
  | "akuari"
  | "anitop"
  | "consumet";

export interface SearchResult {
  malId: number;
  titleRomaji: string;
  titleEnglish?: string;
  titleIndonesian?: string;
  posterUrl?: string;
  source: AnimeStreamingSourceId;
  matchedViaNormalizedTitle: boolean;
}

export interface StreamResult {
  sourceId: AnimeStreamingSourceId;
  sourceTitle: string;
  sourceSlug: string;
  episodeNumber?: number;
  matchedViaNormalizedTitle: boolean;
}

/**
 * Normalisasi judul untuk pencocokan antar sumber.
 * Menghapus tahun, tanda baca, kata penentu, dan rapikan spasi.
 */
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\(\d{4}\)/, "")               // hapus tahun di kurung: (2002)
    .replace(/[^\w\s]/g, " ")               // ganti tanda baca dengan spasi
    .replace(/\s+/g, " ")                   // rapikan spasi ganda
    .trim()
    .replace(
      /\b(sub indo|subtitle indonesia|batch|mkv|mp4|hd|720p|1080p|season|episode|sub|indo)\b/g,
      ""
    )                                       // hapus kata penentu
    .trim();
}

/**
 * Buat timeout promise untuk fetch.
 */
function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  return fetch(url, {
    signal: controller.signal,
    headers: { Accept: "application/json" },
  }).finally(() => clearTimeout(timeoutId));
}

/**
 * Cari judul ke satu sumber streaming.
 * Mengembalikan hasil pertama yang cocok atau null jika gagal/kosong.
 */
async function searchOneSource(
  source: (typeof ANIME_STREAMING_SOURCES)[number],
  normalizedTitle: string
): Promise<SearchResult | null> {
  if (!source.baseUrl || !source.searchEndpoint) {
    return null;
  }

  const url = new URL(
    source.baseUrl.replace(/\/$/, "") +
    source.searchEndpoint.replace(":query", encodeURIComponent(normalizedTitle))
  );

  try {
    const response = await fetchWithTimeout(url.toString(), source.timeoutMs ?? ANIME_STREAMING_TIMEOUT_PER_SOURCE_MS);

    if (!response.ok) {
      return null;
    }

    const json = await response.json();
    const results = json?.data ?? json?.results ?? json ?? [];

    if (!Array.isArray(results) || results.length === 0) {
      return null;
    }

    const first = results[0] as Record<string, unknown>;

    return {
      malId: Number(first["mal_id"] ?? first["id"] ?? 0),
      titleRomaji: String(first["title"] ?? first["title_romaji"] ?? first["name"] ?? ""),
      titleEnglish: first["title_english"] ? String(first["title_english"]) : undefined,
      titleIndonesian: first["title_indonesian"] ? String(first["title_indonesian"]) : undefined,
      posterUrl: first["poster_url"] ?? first["image"] ?? first["poster"] ? String(first["poster_url"] ?? first["image"] ?? first["poster"]) : undefined,
      source: source.id as AnimeStreamingSourceId,
      matchedViaNormalizedTitle: true,
    };
  } catch {
    return null;
  }
}

/**
 * Failover berurutan ke semua sumber streaming non-YouTube.
 * Mencoba satu per satu sesuai prioritas dengan timeout per sumber.
 * Berhenti pada sumber pertama yang berhasil mengembalikan data.
 */
export async function searchAnimeFallback(
  normalizedTitle: string
): Promise<SearchResult | null> {
  const startTime = Date.now();

  for (const source of ANIME_STREAMING_SOURCES) {
    // Cek apakah total waktu masih dalam batas
    if (Date.now() - startTime >= ANIME_STREAMING_TIMEOUT_TOTAL_MS) {
      break;
    }

    // Sisa waktu untuk sumber ini
    const remaining = ANIME_STREAMING_TIMEOUT_TOTAL_MS - (Date.now() - startTime);
    const timeoutForSource = Math.min(
      source.timeoutMs ?? ANIME_STREAMING_TIMEOUT_PER_SOURCE_MS,
      remaining
    );

    if (timeoutForSource <= 0) {
      break;
    }

    const result = await searchOneSource(source, normalizedTitle);
    if (result) {
      return result;
    }
  }

  return null;
}

/**
 * Cari detail episode dari sumber streaming.
 * Digunakan saat user memilih episode tertentu dari sumber cadangan.
 */
export async function getEpisodeFromSource(
  sourceId: AnimeStreamingSourceId,
  slug: string
): Promise<{ sourceId: AnimeStreamingSourceId; sourceSlug: string; episodeNumber?: number; embedUrl?: string } | null> {
  const source = ANIME_STREAMING_SOURCES.find((s) => s.id === sourceId);

  if (!source || !source.baseUrl || !source.episodeEndpoint) {
    return null;
  }

  const url = new URL(
    source.baseUrl.replace(/\/$/, "") +
    source.episodeEndpoint.replace(":slug", encodeURIComponent(slug))
  );

  try {
    const response = await fetchWithTimeout(url.toString(), source.timeoutMs ?? ANIME_STREAMING_TIMEOUT_PER_SOURCE_MS);

    if (!response.ok) {
      return null;
    }

    const json = await response.json();
    const data = json?.data ?? json ?? {};

    return {
      sourceId,
      sourceSlug: slug,
      episodeNumber: data["episode_number"] ?? data["episode"] ?? undefined,
      embedUrl: data["embed_url"] ?? data["video_url"] ?? data["url"] ?? undefined,
    };
  } catch {
    return null;
  }
}
