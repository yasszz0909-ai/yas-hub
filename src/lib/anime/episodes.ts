/**
 * Fungsi daftar episode AnimeHub.
 * Sumber utama: Jikan (mal_id). Cadangan: jumlah episode dari cache katalog.
 */

import { getCatalogDetail, getCatalogDetailFromCache } from "./catalog";
import { getCatalogSource } from "./sources.config";

export interface AnimeEpisode {
  malId: number;
  number: number;
  title?: string;
  airedAt?: string;
  filler?: boolean;
  recap?: boolean;
}

export interface EpisodeListResult {
  malId: number;
  episodes: AnimeEpisode[];
  total: number;
  hasMore: boolean;
  source: "jikan" | "cache" | "none";
}

const JIKAN_TIMEOUT_MS = 4000;
const MAX_PAGES = 10;

function jikanBaseUrl(): string {
  return getCatalogSource("jikan")?.baseUrl || "https://api.jikan.moe/v4";
}

async function fetchJsonWithTimeout(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), JIKAN_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Jikan error: ${response.status}`);
    }

    return response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

function normalizeEpisode(item: unknown, malId: number): AnimeEpisode | null {
  const d = item as Record<string, unknown>;
  const number = Number(d["mal_id"]);
  if (!Number.isFinite(number) || number <= 0) {
    return null;
  }

  return {
    malId,
    number,
    title: d["title"] ? String(d["title"]) : undefined,
    airedAt: d["aired"] ? String(d["aired"]) : undefined,
    filler: typeof d["filler"] === "boolean" ? (d["filler"] as boolean) : undefined,
    recap: typeof d["recap"] === "boolean" ? (d["recap"] as boolean) : undefined,
  };
}

/**
 * Ambil daftar episode dari Jikan. Menggabungkan beberapa halaman hingga habis
 * atau mencapai batas MAX_PAGES.
 */
async function fetchJikanEpisodes(malId: number, maxPages: number): Promise<{
  episodes: AnimeEpisode[];
  hasMore: boolean;
}> {
  const episodes: AnimeEpisode[] = [];
  const seen = new Set<number>();
  let hasMore = false;

  for (let page = 1; page <= maxPages; page += 1) {
    const url = `${jikanBaseUrl()}/anime/${malId}/episodes?page=${page}`;
    const json = (await fetchJsonWithTimeout(url)) as {
      data?: unknown[];
      pagination?: { has_next_page?: boolean };
    };

    const rows = Array.isArray(json.data) ? json.data : [];
    for (const row of rows) {
      const episode = normalizeEpisode(row, malId);
      if (episode && !seen.has(episode.number)) {
        seen.add(episode.number);
        episodes.push(episode);
      }
    }

    hasMore = Boolean(json.pagination?.has_next_page);
    if (!hasMore || rows.length === 0) {
      break;
    }
  }

  episodes.sort((a, b) => a.number - b.number);
  return { episodes, hasMore };
}

/**
 * Daftar episode untuk satu anime (mal_id).
 * Jika Jikan gagal, pakai jumlah episode dari cache katalog sebagai daftar
 * nomor episode tanpa judul.
 */
export async function getEpisodesByMalId(
  malId: number,
  options: { maxPages?: number } = {}
): Promise<EpisodeListResult> {
  const maxPages = Math.max(1, Math.min(options.maxPages ?? MAX_PAGES, MAX_PAGES));

  try {
    const { episodes, hasMore } = await fetchJikanEpisodes(malId, maxPages);

    if (episodes.length > 0) {
      return {
        malId,
        episodes,
        total: episodes.length,
        hasMore,
        source: "jikan",
      };
    }
  } catch {
    // Lanjut ke cadangan cache katalog.
  }

  const cache = await getCatalogDetailFromCache(malId);
  let totalFromCache = cache.data?.episodes ?? 0;

  if (totalFromCache === 0) {
    try {
      const detail = await getCatalogDetail(malId);
      totalFromCache = detail.data?.episodes ?? 0;
    } catch {
      // Tetap kosong bila sumber detail juga gagal.
    }
  }

  if (totalFromCache > 0 && totalFromCache <= 5000) {
    const episodes: AnimeEpisode[] = [];
    for (let number = 1; number <= totalFromCache; number += 1) {
      episodes.push({ malId, number });
    }
    return {
      malId,
      episodes,
      total: episodes.length,
      hasMore: false,
      source: "cache",
    };
  }

  return {
    malId,
    episodes: [],
    total: 0,
    hasMore: false,
    source: "none",
  };
}
