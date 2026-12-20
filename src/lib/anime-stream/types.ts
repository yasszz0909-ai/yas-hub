/**
 * Shared types untuk AnimeHub Stream Resolver.
 * Digunakan oleh API route dan Frontend AnimePlayer.
 */

export type StreamType = "hls" | "mp4" | "youtube" | "archive" | "proxy";

export interface SubtitleTrack {
  label: string;
  url: string;
  lang: "id" | "en" | "ja";
}

export interface StreamCandidate {
  id: string;
  label: string;
  type: StreamType;
  url: string;
  quality?: string;
  isSubId: boolean;
  subtitles?: SubtitleTrack[];
}

export interface StreamResolverResult {
  sources: StreamCandidate[];
  cached: boolean;
  checkedAt: string;
}

export interface StreamAdapter {
  name: string;
  priority: number;
  search(title: string): Promise<{ id: string; title: string }[]>;
  getEpisodes(animeId: string): Promise<{ episode: number; url: string }[]>;
  resolveStreams(episodeUrl: string): Promise<StreamCandidate[]>;
}

export interface ResolverOptions {
  title: string;
  episode: number;
  malId?: number;
}

export interface DomainConfig {
  domains: Record<string, string[]>;
  lastUpdated: string;
}