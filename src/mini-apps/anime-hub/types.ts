export type MetadataProvider = "anilist" | "jikan";

export type AnimeStreamingStatus = "available" | "pending" | "unavailable";

export interface Anime {
  /** Numeric id from the source provider (AniList id or MyAnimeList id for Jikan). */
  id: number;
  provider: MetadataProvider;
  title: string;
  titleEnglish?: string;
  titleNative?: string;
  synonyms: string[];
  coverImage?: string;
  bannerImage?: string;
  synopsis?: string;
  genres: string[];
  /** Normalized status: ongoing | completed | upcoming | unknown */
  status: "ongoing" | "completed" | "upcoming" | "unknown";
  statusLabel?: string;
  episodes?: number;
  year?: number;
  /** Rating normalized to 0-100 (AniList averageScore, or Jikan score x10). */
  score?: number;
  /** AniList popularity count. Undefined for Jikan. */
  popularity?: number;
  format?: string;
  siteUrl?: string;
}

export interface RelatedAnime {
  id: number;
  provider: MetadataProvider;
  title: string;
  coverImage?: string;
}

export interface AnimeDetail extends Anime {
  related: RelatedAnime[];
  studios: string[];
}

export interface AnimeListFilters {
  query?: string;
  genre?: string;
  status?: "ongoing" | "completed" | "";
  year?: number | "";
  season?: "WINTER" | "SPRING" | "SUMMER" | "FALL";
}

export type AnimeListSort = "TRENDING_DESC" | "POPULARITY_DESC" | "START_DATE_DESC";

export interface AnimeListResult {
  items: Anime[];
  page: number;
  hasNextPage: boolean;
  source: MetadataProvider;
}

export type StreamingProvider = "youtube" | "dailymotion" | "archive" | "hls";

export interface AnimeStreamingSource {
  provider: StreamingProvider;
  /** Label untuk ditampilkan ke pengguna (mis. "Muse Indonesia", "Dailymotion", "Internet Archive") */
  label: string;
  /** URL sumber asli (untuk referensi / buka di tab baru) */
  sourceUrl?: string;
  /** Ketersediaan wilayah (ISO 3166-1 alpha-2, kosong = tidak terbatas) */
  regionAvailability?: string[];
  licenseVerification: "verified" | "unverified" | "pending";
  /** Status embed: "allowed" = bisa diputar di dalam website, "unknown" = belum diuji, "blocked" = tidak bisa di-embed */
  embeddingStatus: "allowed" | "unknown" | "blocked";
  /** Kualitas maksimum yang diketahui (opsional) */
  maxQuality?: "360p" | "480p" | "720p" | "1080p";
  /** Tanggal verifikasi terakhir (ISO string) */
  verifiedAt?: string;
  /** Status verifikasi overall */
  verificationStatus: "verified" | "pending" | "unavailable";
}

/** Spesifik untuk YouTube playlist/video */
export interface YouTubeStreamSource extends AnimeStreamingSource {
  provider: "youtube";
  playlistId?: string;
  videoId?: string;
  channelName: string;
  channelUrl: string;
  language?: string;
}

/** Spesifik untuk Dailymotion video */
export interface DailymotionStreamSource extends AnimeStreamingSource {
  provider: "dailymotion";
  videoId: string;
  channelName?: string;
}

/** Spesifik untuk Internet Archive item */
export interface ArchiveStreamSource extends AnimeStreamingSource {
  provider: "archive";
  identifier: string;
  title: string;
  embedUrl: string;
  posterUrl?: string;
  licenseStatus: "cc" | "public-domain-marker" | "unknown";
}

/** Spesifik untuk HLS (.m3u8) + WebVTT */
export interface HlsStreamSource extends AnimeStreamingSource {
  provider: "hls";
  manifestUrl: string;
  subtitleUrl?: string;
  subtitleLang?: string;
}

export type StreamSource = YouTubeStreamSource | DailymotionStreamSource | ArchiveStreamSource | HlsStreamSource;

export interface PlayableAnime {
  animeId: number;
  provider: MetadataProvider;
  providerAnimeId: number;
  /** Semua sumber streaming yang tersedia untuk anime ini. */
  sources: StreamSource[];
  /** Sumber default yang akan dimuat pertama kali. */
  defaultSourceIndex: number;
  lastVerifiedAt?: string;
}

export interface LibraryItem {
  animeId: number;
  provider: MetadataProvider;
  title: string;
  coverImage?: string;
  episodeLabel?: string;
  positionSeconds?: number;
  updatedAt?: string;
}

export interface AnimeUserLibrary {
  watchlist: LibraryItem[];
  favorites: LibraryItem[];
  history: LibraryItem[];
  schemaReady: boolean;
  configured: boolean;
}
