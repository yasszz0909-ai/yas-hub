/**
 * TypeScript interfaces untuk MiniApp AnimeHub.
 */

export type AnimeCatalogSourceId = "jikan" | "anilist" | "kitsu" | "shikimori" | "ann";

export type YoutubeChannelId = "muse_id" | "ani_one_id";

export interface AnimeCatalogItem {
  malId: number;
  titleRomaji: string;
  titleEnglish?: string;
  titleIndonesian?: string;
  titleNormalized: string;
  synopsis?: string;
  episodes?: number;
  status?: string;
  season?: string;
  year?: number;
  score?: number;
  posterUrl?: string;
  posterUrlSmall?: string;
  posterUrlLarge?: string;
  genres: string[];
  studios: string[];
  source: AnimeCatalogSourceId;
  /** true hanya bila ada mapping terverifikasi (status resolved). */
  watchable?: boolean;
}

export interface AnimeEpisode {
  malId: number;
  number: number;
  title?: string;
  airedAt?: string;
  filler?: boolean;
  recap?: boolean;
}

export type ScheduleDayName =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface ScheduleBroadcast {
  day: ScheduleDayName | null;
  time: string | null;
  timezone: string | null;
}

export interface ScheduleItem {
  malId: number;
  title: string;
  posterUrl?: string;
  score?: number;
  genres: string[];
  broadcast: ScheduleBroadcast;
}

export interface ScheduleDay {
  day: ScheduleDayName;
  anime: ScheduleItem[];
}

export type PlaybackType = "official" | "fallback" | "unavailable";

export interface PlaybackResult {
  malId: number;
  episode: number;
  type: PlaybackType;
  embedUrl?: string;
  channel?: YoutubeChannelId;
  playlistId?: string;
  videoId?: string;
  totalEpisodes?: number;
  sourceId?: string;
  sourceTitle?: string;
  matchScore?: number;
  message?: string;
}

export interface HistoryEntry {
  malId: number;
  title: string;
  posterUrl?: string;
  episode: number;
  totalEpisodes?: number;
  updatedAt: string;
}

export interface BookmarkEntry {
  malId: number;
  title: string;
  posterUrl?: string;
  score?: number;
  addedAt: string;
}

export interface ProgressEntry {
  malId: number;
  episode: number;
  updatedAt: string;
}

export type LibraryStatus = "watching" | "completed" | "dropped" | "plan_to_watch";

export interface LibraryEntry {
  malId: number;
  status: LibraryStatus;
  currentEpisode: number;
  score: number | null;
  isFavorite: boolean;
  lastWatchedAt: string | null;
  createdAt: string;
  updatedAt: string;
  anime: AnimeCatalogItem | null;
}

export interface LibraryResponse {
  data: LibraryEntry[];
  authenticated: boolean;
  configured: boolean;
  schemaReady: boolean;
  message?: string;
}

export interface AnimeReview {
  id: string;
  userId: string;
  displayName: string;
  rating: number;
  body: string;
  isSpoiler: boolean;
  createdAt: string;
  updatedAt: string;
  isOwn?: boolean;
}

export interface ReviewResponse {
  data: AnimeReview[];
  summary: {
    count: number;
    average: number | null;
  };
  authenticated: boolean;
  hasReviewed: boolean;
  schemaReady: boolean;
}
