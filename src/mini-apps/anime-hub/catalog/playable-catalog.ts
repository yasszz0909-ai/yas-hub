import type { Anime, AnimeStreamingStatus, PlayableAnime } from "../types";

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

const MUSE_CHANNEL_NAME = "Muse Indonesia";
const MUSE_CHANNEL_URL = "https://www.youtube.com/@MuseIndonesia";
const VERIFIED_AT = "2026-12-19T00:00:00.000Z";

/**
 * PLAYABLE_CATALOG — daftar sumber streaming resmi yang SUDAH diverifikasi.
 *
 * Hanya berisi entri yang matchedAnimeId-nya sudah cocok dengan AniList ID asli
 * dari source-directory.json (status VERIFIED). Entri PENDING_REVIEW dengan
 * matchedAnimeId null dimasukkan ke Source Directory, bukan ke Playable Catalog,
 * karena belum diketahui judul anime aslinya.
 *
 * ATURAN:
 * - Jangan tambahkan playlistId/videoId tanpa memverifikasi langsung di kanal resmi pemegang lisensi.
 * - Setiap entri di bawah ini diverifikasi lewat YouTube oEmbed (HTTP 200).
 * - Hanya channel Muse Indonesia yang sudah diverifikasi detail-nya.
 */
export const PLAYABLE_CATALOG: readonly PlayableAnime[] = Object.freeze([
  {
    animeId: 180136,
    provider: "anilist",
    providerAnimeId: 180136,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztbWhdmVP8yU_0qG27x6iX43",
    playlistTitle: "Kesatria Kelas Berat Tereinkarnasi yang Diasingkan [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 182205,
    provider: "anilist",
    providerAnimeId: 182205,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztbl5IdZxm_aC5G7U5QYHjTG",
    playlistTitle: "(Tensura) Bereinkarnasi Malah Menjadi Slime [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 183231,
    provider: "anilist",
    providerAnimeId: 183231,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztaSr8LdNGYYE1E_52_E-qf2",
    playlistTitle: "Rilakkuma [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 4654,
    provider: "anilist",
    providerAnimeId: 4654,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztZEmovyH76p5rW4_-D2cGK0",
    playlistTitle: "A Certain Magical Index [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 8937,
    provider: "anilist",
    providerAnimeId: 8937,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztYkOTyEMl3BKG2sxwnHYTxe",
    playlistTitle: "A Certain Magical Index II [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 100185,
    provider: "anilist",
    providerAnimeId: 100185,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztZQRkvKpTG77pCYM0Y4Lmog",
    playlistTitle: "A Certain Magical Index III [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 6213,
    provider: "anilist",
    providerAnimeId: 6213,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztZC46EV_N7yorBU3yNkP_yx",
    playlistTitle: "A Certain Scientific Railgun [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 16049,
    provider: "anilist",
    providerAnimeId: 16049,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztYPsdynBf0SgrsT0EeRuHHi",
    playlistTitle: "A Certain Scientific Railgun S [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 186742,
    provider: "anilist",
    providerAnimeId: 186742,
    streamingProvider: "youtube",
    playlistId: "PLe0J1xBsqrvQ",
    playlistTitle: "A Certain Item of Dark Side [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 129898,
    provider: "anilist",
    providerAnimeId: 129898,
    streamingProvider: "youtube",
    playlistId: "PLPanbgyToztb9yKUoPxMyV207MpGzwYfh",
    playlistTitle: "Pembunuh Terhebat di Dunia Reinkarnasi Menjadi Bangsawan Dunia lain [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    animeId: 187402,
    provider: "anilist",
    providerAnimeId: 187402,
    streamingProvider: "youtube",
    playlistId: "PLOp4VKjM-d10",
    playlistTitle:
      "Reinkarnasi Santa Agung yang Menyembunyikan Jati Dirinya Sebagai Santa [Takarir Indonesia]",
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    region: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    verifiedAt: VERIFIED_AT,
    verificationStatus: "verified",
  },
]);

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

/**
 * True when the entry has a valid playlist/video ID — regardless of verification status.
 * This is used to determine if a "Tonton" button should appear.
 */
export function isPlayable(entry: PlayableAnime | undefined): entry is PlayableAnime {
  return Boolean(entry && hasPlayableSource(entry));
}

/** Legacy alias — kept for backward compatibility. Use isPlayable() instead. */
export function isVerifiedPlayable(entry: PlayableAnime | undefined): entry is PlayableAnime {
  return isPlayable(entry);
}

/** True only when the entry is fully verified AND has a valid playlist/video ID. */
export function isFullyVerified(entry: PlayableAnime | undefined): entry is PlayableAnime {
  return Boolean(
    entry && entry.verificationStatus === "verified" && hasPlayableSource(entry)
  );
}

export function getVerifiedPlayableEntry(
  provider: string,
  providerAnimeId: number
): PlayableAnime | undefined {
  const entry = getPlayableEntry(provider, providerAnimeId);
  return isPlayable(entry) ? entry : undefined;
}

/** Streaming status shown as a badge on cards and detail pages. */
export function getStreamingStatus(provider: string, providerAnimeId: number): AnimeStreamingStatus {
  const entry = getPlayableEntry(provider, providerAnimeId);
  if (!entry) return "unavailable";
  if (hasPlayableSource(entry)) return "available";
  return "unavailable";
}

export function getStreamingStatusForAnime(anime: Pick<Anime, "provider" | "id">): AnimeStreamingStatus {
  return getStreamingStatus(anime.provider, anime.id);
}

/** IDs that may enter the main catalog. Only fully verified entries with real AniList IDs. */
export function getVerifiedCatalogIds(): number[] {
  return PLAYABLE_CATALOG.filter(
    (entry) => entry.provider === "anilist" && isFullyVerified(entry)
  ).map((entry) => entry.providerAnimeId);
}

export const STREAMING_STATUS_LABELS: Record<AnimeStreamingStatus, string> = {
  available: "Streaming Tersedia",
  pending: "Menunggu Verifikasi",
  unavailable: "Belum Tersedia untuk Streaming",
};

export const PLAYLIST_VIDEO_COUNTS: Readonly<Record<string, number>> = Object.freeze({
  "PLPanbgyToztbWhdmVP8yU_0qG27x6iX43": 25,
  "PLPanbgyToztbl5IdZxm_aC5G7U5QYHjTG": 113,
  "PLPanbgyToztaSr8LdNGYYE1E_52_E-qf2": 34,
  "PLPanbgyToztZEmovyH76p5rW4_-D2cGK0": 24,
  "PLPanbgyToztYkOTyEMl3BKG2sxwnHYTxe": 24,
  "PLPanbgyToztZQRkvKpTG77pCYM0Y4Lmog": 26,
  "PLPanbgyToztZC46EV_N7yorBU3yNkP_yx": 24,
  "PLPanbgyToztYPsdynBf0SgrsT0EeRuHHi": 24,
  "PLe0J1xBsqrvQ": 11,
  "PLPanbgyToztb9yKUoPxMyV207MpGzwYfh": 13,
  "PLOp4VKjM-d10": 13,
});

export function getPlaylistVideoCount(playlistId: string | undefined): number | undefined {
  return playlistId ? PLAYLIST_VIDEO_COUNTS[playlistId] : undefined;
}

export function getVerificationStatusesForEntry(
  entry: PlayableAnime | undefined
): VerificationStatuses | null {
  if (!entry) return null;
  const playable = isPlayable(entry);
  const fullyVerified = isFullyVerified(entry);
  const state = (ok: boolean): VerificationState => (ok ? "verified" : "pending");
  return {
    CHANNEL_VERIFIED: state(
      playable && entry.channelName === MUSE_CHANNEL_NAME
    ),
    PLAYLIST_VERIFIED: state(playable),
    METADATA_VERIFIED: state(playable),
    VIDEO_LIST_VERIFIED: state(playable && Boolean(getPlaylistVideoCount(entry.playlistId))),
    REGION_VERIFIED: "not_tested",
    EMBEDDING_VERIFIED: "not_tested",
    PLAYBACK_VERIFIED: "not_tested",
    LICENSE_VERIFIED: state(playable && entry.licenseVerification === "verified"),
  };
}