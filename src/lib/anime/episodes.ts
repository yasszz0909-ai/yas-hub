/**
 * Fungsi daftar episode AnimeHub.
 * Hanya episode dengan stream terverifikasi yang ditampilkan ke publik.
 */

import { getCatalogDetailFromCache } from "./catalog";
import { getVerifiedEpisodesByMalId } from "./failover";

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
  source: "verified" | "none";
}

/**
 * Daftar episode untuk satu anime (mal_id). Jikan tidak dipakai sebagai bukti
 * playability: hanya mapping episode yang stream-nya berhasil diambil.
 */
export async function getEpisodesByMalId(
  malId: number,
  _options: { maxPages?: number } = {}
): Promise<EpisodeListResult> {
  const detail = await getCatalogDetailFromCache(malId);
  if (!detail.data) {
    return { malId, episodes: [], total: 0, hasMore: false, source: "none" };
  }

  try {
    const verified = await getVerifiedEpisodesByMalId(malId);
    const episodes: AnimeEpisode[] = verified.map((episode) => ({
      malId,
      number: episode.episodeNumber,
      title: episode.title || undefined,
    }));
    return {
      malId,
      episodes,
      total: episodes.length,
      hasMore: false,
      source: episodes.length > 0 ? "verified" : "none",
    };
  } catch {
    return { malId, episodes: [], total: 0, hasMore: false, source: "none" };
  }
}
