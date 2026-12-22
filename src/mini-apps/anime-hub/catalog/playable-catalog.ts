import type {
  Anime,
  AnimeStreamingStatus,
  PlayableAnime,
  StreamSource,
} from "../types";
import {
  PLAYABLE_CATALOG,
  getAllPlayableAnimeIds,
  getPlayableByAnimeId,
  getSourceCounts,
  playableByAnimeId,
  RESOLVER_PLAYABLE_IDS,
  RESOLVER_VERIFIED_IDS,
} from "./streaming-sources.ts";

const RESOLVER_MATCHED_SET = new Set<number>(RESOLVER_PLAYABLE_IDS);
const RESOLVER_VERIFIED_SET = new Set<number>(RESOLVER_VERIFIED_IDS);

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
  getSourceCounts,
  playableByAnimeId,
};
export type { StreamSource };

/**
 * Dapatkan entri playable terverifikasi untuk anime dari PLAYABLE_CATALOG.
 */
export function getPlayableEntry(
  provider: string,
  providerAnimeId: number
): PlayableAnime | undefined {
  // Semua ID katalog streaming terverifikasi memakai ID AniList.
  if (provider !== "anilist") return undefined;
  const entry = getPlayableByAnimeId(providerAnimeId);
  return entry && entry.provider === "anilist" ? entry : undefined;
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
  const entry = getPlayableEntry(provider, providerAnimeId);
  return isVerifiedPlayable(entry) ? entry : undefined;
}

/** Streaming status untuk badge di kartu dan halaman detail. */
export function getStreamingStatus(
  provider: string,
  providerAnimeId: number
): AnimeStreamingStatus {
  if (provider !== "anilist") return "unavailable";
  const entry = getPlayableEntry(provider, providerAnimeId);
  if (!entry) return "unavailable";
  if (entry.sources.some((s) => s.embeddingStatus === "allowed")) return "available";
  if (entry.sources.some((s) => s.verificationStatus === "pending")) return "pending";
  return "unavailable";
}

export function getStreamingStatusForAnime(
  anime: Pick<Anime, "provider" | "id">
): AnimeStreamingStatus {
  if (anime.provider !== "anilist") return "unavailable";
  const status = getStreamingStatus(anime.provider, anime.id);
  if (status === "available" || status === "pending") return status;
  if (RESOLVER_VERIFIED_SET.has(anime.id)) return "available";
  if (RESOLVER_MATCHED_SET.has(anime.id)) return "matched";
  return "unavailable";
}

/** True bila judul sudah diverifikasi benar-benar mengembalikan stream. */
export function isResolverVerified(providerAnimeId: number): boolean {
  return RESOLVER_VERIFIED_SET.has(providerAnimeId);
}

/** ID anime yang memiliki minimal 1 sumber streaming terverifikasi. */
export function getVerifiedCatalogIds(): number[] {
  return Array.from(
    new Set([
      ...getAllPlayableAnimeIds(),
      ...RESOLVER_VERIFIED_IDS,
    ])
  );
}

/** ID anime yang judulnya cocok dengan sumber, tetapi stream belum diverifikasi. */
export function getMatchedCatalogIds(): number[] {
  return RESOLVER_PLAYABLE_IDS.filter((id) => !RESOLVER_VERIFIED_SET.has(id));
}

/** Label status streaming. */
export const STREAMING_STATUS_LABELS: Record<AnimeStreamingStatus, string> = {
  available: "Terverifikasi",
  matched: "Cocok (Belum Diverifikasi)",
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