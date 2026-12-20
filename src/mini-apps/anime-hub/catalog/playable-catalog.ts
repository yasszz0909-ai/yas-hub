import type {
  Anime,
  AnimeStreamingStatus,
  MetadataProvider,
  PlayableAnime,
  StreamSource,
} from "../types";
import {
  PLAYABLE_CATALOG,
  getAllPlayableAnimeIds,
  getPlayableByAnimeId,
  getPlaylistVideoCount,
  getProxyAdapterSources,
  getSourceCounts,
  playableByAnimeId,
} from "./streaming-sources.ts";

export type VerificationState = "verified" | "pending" | "blocked" | "not_tested";

export interface VerificationStatuses {
  CHANNEL_VERIFIED: VerificationState;
  PLAYLIST_VERIFIED: VerificationState;
  METADATA_VERIFIED: VerificationState;
  VIDEO_LIST_VERIFIED: VerificationState;
  REGION_VERIFIED: VerificationState;
  EMBEDDING_VERIFIED: VerificationState;
  PLAYBACK_VERIFIED: VerificationState;
  LICENSE_VERIFIED: VerificationState;
}

/** Re-export dari streaming-sources untuk kompatibilitas. */
export {
  PLAYABLE_CATALOG,
  getAllPlayableAnimeIds,
  getPlayableByAnimeId,
  getPlaylistVideoCount,
  getSourceCounts,
  playableByAnimeId,
};
export type { StreamSource };

/**
 * Dapatkan entri playable untuk anime. Mengembalikan entri dengan semua sumber
 * streaming yang tersedia (YouTube, Archive, dll.).
 *
 * Untuk anime yang tidak terdaftar secara statis di PLAYABLE_CATALOG,
 * mengembalikan entri fallback dengan proxy adapter sources. Video URL aktual
 * akan diselesaikan secara dinamis oleh resolver melalui /api/anime/stream
 * saat pemutar dimuat, sehingga setiap anime dari katalog AniList dapat
 * dicoba ditonton.
 */
export function getPlayableEntry(
  provider: string,
  providerAnimeId: number
): PlayableAnime | undefined {
  const entry = getPlayableByAnimeId(providerAnimeId);
  if (entry) return entry;

  // Fallback: setiap anime dapat diputar melalui proxy adapter sources.
  const proxySources = getProxyAdapterSources();
  if (proxySources.length > 0) {
    return {
      animeId: providerAnimeId,
      provider: provider as MetadataProvider,
      providerAnimeId: providerAnimeId,
      sources: proxySources,
      defaultSourceIndex: 0,
      lastVerifiedAt: proxySources[0]?.verifiedAt,
    };
  }

  return undefined;
}

/**
 * True ketika anime memiliki minimal 1 sumber streaming.
 */
export function isPlayable(entry: PlayableAnime | undefined): entry is PlayableAnime {
  return Boolean(entry && entry.sources && entry.sources.length > 0);
}

/** True ketika anime memiliki setidaknya satu sumber yang verified. */
export function isVerifiedPlayable(entry: PlayableAnime | undefined): entry is PlayableAnime {
  return Boolean(
    entry &&
      entry.sources &&
      entry.sources.some((s) => s.verificationStatus === "verified")
  );
}

/** True hanya ketika semua sumber sudah fully verified. */
export function isFullyVerified(entry: PlayableAnime | undefined): entry is PlayableAnime {
  return Boolean(
    entry &&
      entry.sources.length > 0 &&
      entry.sources.every((s) => s.verificationStatus === "verified")
  );
}

export function getVerifiedPlayableEntry(
  provider: string,
  providerAnimeId: number
): PlayableAnime | undefined {
  const entry = getPlayableByAnimeId(providerAnimeId);
  return isVerifiedPlayable(entry) ? entry : undefined;
}

/** Streaming status untuk badge di kartu dan halaman detail. */
export function getStreamingStatus(
  provider: string,
  providerAnimeId: number
): AnimeStreamingStatus {
  const entry = getPlayableEntry(provider, providerAnimeId);
  if (!entry) return "unavailable";
  if (entry.sources.some((s) => s.embeddingStatus === "allowed")) return "available";
  if (entry.sources.some((s) => s.verificationStatus === "pending")) return "pending";
  return "unavailable";
}

export function getStreamingStatusForAnime(
  anime: Pick<Anime, "provider" | "id">
): AnimeStreamingStatus {
  return getStreamingStatus(anime.provider, anime.id);
}

/** ID anime yang memiliki minimal 1 sumber streaming. */
export function getVerifiedCatalogIds(): number[] {
  return getAllPlayableAnimeIds();
}

/** Label status streaming. */
export const STREAMING_STATUS_LABELS: Record<AnimeStreamingStatus, string> = {
  available: "Streaming Tersedia",
  pending: "Menunggu Verifikasi",
  unavailable: "Belum Tersedia untuk Streaming",
};

/** Statistik sumber streaming. */
export function getStreamingSourceCounts() {
  return getSourceCounts();
}

/** Verifikasi status detail untuk satu entri. */
export function getVerificationStatusesForEntry(
  entry: PlayableAnime | undefined
): VerificationStatuses | null {
  if (!entry) return null;
  const playable = isPlayable(entry);
  const fullyVerified = isFullyVerified(entry);
  const state = (ok: boolean): VerificationState => (ok ? "verified" : "pending");
  return {
    CHANNEL_VERIFIED: state(playable),
    PLAYLIST_VERIFIED: state(playable),
    METADATA_VERIFIED: state(playable),
    VIDEO_LIST_VERIFIED: state(playable),
    REGION_VERIFIED: "not_tested",
    EMBEDDING_VERIFIED: "not_tested",
    PLAYBACK_VERIFIED: "not_tested",
    LICENSE_VERIFIED: state(
      playable && entry.sources.some((s) => s.licenseVerification === "verified")
    ),
  };
}

/** Dapatkan sumber default (pertama) untuk anime. */
export function getDefaultSource(
  entry: PlayableAnime
): StreamSource | undefined {
  if (!entry.sources || entry.sources.length === 0) return undefined;
  return entry.sources[entry.defaultSourceIndex ?? 0];
}