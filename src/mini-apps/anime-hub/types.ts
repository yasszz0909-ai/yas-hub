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

export interface AnimeStreamingSource {
  provider: "youtube";
  playlistId?: string;
  videoId?: string;
  channelName: string;
  channelUrl: string;
  language?: string;
  regionAvailability?: string[];
  licenseVerification: "verified" | "unverified";
  embeddingStatus: "allowed" | "unknown" | "blocked";
}

export interface PlayableAnime {
  animeId: number;
  provider: MetadataProvider;
  providerAnimeId: number;
  streamingProvider: "youtube";
  playlistId?: string;
  videoId?: string;
  /** Judul playlist/video as returned by YouTube oEmbed at verification time. */
  playlistTitle?: string;
  channelName: string;
  channelUrl: string;
  language?: string;
  region?: string[];
  licenseVerification: "verified" | "unverified";
  embeddingStatus: "allowed" | "unknown" | "blocked";
  verifiedAt?: string;
  verificationStatus: "verified" | "pending" | "unavailable";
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
