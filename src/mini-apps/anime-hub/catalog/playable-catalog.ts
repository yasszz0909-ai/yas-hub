import type { Anime, AnimeStreamingStatus, PlayableAnime } from "../types";

// Helpers are kept inline so this module stays dependency-free for unit tests.
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID_PATTERN = /^(PL|UU|LL|OL|FL)[A-Za-z0-9_-]{10,}$/;

function normalizeAnimeKey(provider: string, id: number): string {
  return `${provider}:${id}`;
}

function hasPlayableSource(entry: PlayableAnime): boolean {
  return (
    (typeof entry.playlistId === "string" && PLAYLIST_ID_PATTERN.test(entry.playlistId)) ||
    (typeof entry.videoId === "string" && VIDEO_ID_PATTERN.test(entry.videoId))
  );
}

/**
 * Official channels that may be used as sources once a specific playlist/video is verified.
 * Channel URLs are reference points only. They are NOT proof that a title is playable.
 */
export const OFFICIAL_CHANNEL_REFERENCES = Object.freeze([
  {
    channelName: "Muse Indonesia",
    channelUrl: "https://www.youtube.com/@MuseIndonesia",
    language: "id",
  },
  {
    channelName: "Ani-One Asia",
    channelUrl: "https://www.youtube.com/@AniOneAsia",
    language: "zh-Hant",
    note: "Banyak judul dibatasi wilayah Asia tertentu. Verifikasi region sebelum menandai verified.",
  },
] as const);

/**
 * PLAYABLE_CATALOG — daftar sumber streaming resmi yang SUDAH diverifikasi.
 *
 * ATURAN:
 * - Jangan tambahkan playlistId/videoId tanpa memverifikasi langsung di kanal resmi pemegang lisensi.
 * - Entri tanpa sumber terverifikasi tidak boleh diberi verificationStatus "verified".
 * - Saat ini katalog sengaja KOSONG karena belum ada playlist/video resmi yang diverifikasi
 *   di lingkungan pengembangan ini. Semua judul akan menampilkan "Belum tersedia untuk streaming".
 *
 * Cara menambah entri: lihat ANIMEHUB_IMPLEMENTATION_REPORT.md bagian 8.
 */
export const PLAYABLE_CATALOG: readonly PlayableAnime[] = Object.freeze([]);

const catalogByKey: ReadonlyMap<string, PlayableAnime> = new Map(
  PLAYABLE_CATALOG.map((entry) => [normalizeAnimeKey(entry.provider, entry.providerAnimeId), entry])
);

/** Returns the catalog entry for an anime, if any (any verification status). */
export function getPlayableEntry(
  provider: string,
  providerAnimeId: number
): PlayableAnime | undefined {
  return catalogByKey.get(normalizeAnimeKey(provider, providerAnimeId));
}

/** True only when the entry is verified AND has a valid playlist/video ID. */
export function isVerifiedPlayable(entry: PlayableAnime | undefined): entry is PlayableAnime {
  return Boolean(
    entry && entry.verificationStatus === "verified" && hasPlayableSource(entry)
  );
}

export function getVerifiedPlayableEntry(
  provider: string,
  providerAnimeId: number
): PlayableAnime | undefined {
  const entry = getPlayableEntry(provider, providerAnimeId);
  return isVerifiedPlayable(entry) ? entry : undefined;
}

/** Streaming status shown as a badge on cards and detail pages. */
export function getStreamingStatus(provider: string, providerAnimeId: number): AnimeStreamingStatus {
  const entry = getPlayableEntry(provider, providerAnimeId);
  if (!entry) return "unavailable";
  if (entry.verificationStatus === "verified" && hasPlayableSource(entry)) return "available";
  return entry.verificationStatus === "pending" ? "pending" : "unavailable";
}

export function getStreamingStatusForAnime(anime: Pick<Anime, "provider" | "id">): AnimeStreamingStatus {
  return getStreamingStatus(anime.provider, anime.id);
}

export const STREAMING_STATUS_LABELS: Record<AnimeStreamingStatus, string> = {
  available: "Streaming Tersedia",
  pending: "Menunggu Verifikasi",
  unavailable: "Belum Tersedia untuk Streaming",
};
