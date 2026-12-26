/**
 * TypeScript interfaces untuk MiniApp AnimeHub.
 */

export type AnimeCatalogSourceId = 'jikan' | 'anilist' | 'kitsu' | 'shikimori' | 'ann';

export type AnimeStreamingSourceId =
  | 'sankavollereii'
  | 'sansekai'
  | 'akuari'
  | 'anitop'
  | 'consumet';

export type YoutubeChannelId = 'muse_id' | 'ani_one_id';

export type WatchStatus = 'watching' | 'completed' | 'dropped' | 'plan_to_watch';

export type StreamType = 'youtube' | 'fallback' | 'unavailable';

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
  fetchedAt: string;
  updatedAt: string;
}

export interface AnimeYoutubeMapping {
  malId: number;
  channel: YoutubeChannelId;
  playlistId?: string;
  videoId?: string;
  episodeNumber?: number;
  isOfficial: boolean;
  verifiedAt: string;
}

export interface AnimeStreamingSourceMapping {
  malId: number;
  sourceId: AnimeStreamingSourceId;
  sourceTitle: string;
  sourceSlug: string;
  episodeNumber?: number;
  checkedAt: string;
}

export interface AnimeSourceCheck {
  sourceId: AnimeStreamingSourceId;
  checkType: 'search' | 'detail' | 'episode';
  query: string;
  status: 'ok' | 'empty' | 'timeout' | 'error';
  responseTimeMs?: number;
  checkedAt: string;
}

export interface AnimeWatchlistItem {
  userId: string;
  malId: number;
  status: WatchStatus;
  currentEpisode: number;
  createdAt: string;
  updatedAt: string;
}

export interface StreamResult {
  type: StreamType;
  channel?: YoutubeChannelId;
  playlistId?: string;
  videoId?: string;
  episodeNumber?: number;
  sourceId?: AnimeStreamingSourceId;
  sourceTitle?: string;
  sourceSlug?: string;
  message?: string;
}

export interface SearchResult {
  malId: number;
  titleRomaji: string;
  titleEnglish?: string;
  titleIndonesian?: string;
  posterUrl?: string;
  source: AnimeCatalogSourceId;
  matchedViaNormalizedTitle: boolean;
}
