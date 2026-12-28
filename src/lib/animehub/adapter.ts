import type {
  SourceAnimeDetail,
  SourceAnimeListItem,
  SourceDiscoveryPage,
  SourceEpisodeListItem,
  SourceEpisodeResolution,
  SourceMirrorDescriptor,
  SourceStatus,
} from "./types";

export type SourceSection = "ongoing" | "completed";

export interface AnimeSourceAdapter {
  source: string;
  discoverPage(section: SourceSection, page: number): Promise<SourceDiscoveryPage>;
  fetchAnimeDetail(slug: string, fallbackStatus: SourceStatus): Promise<SourceAnimeDetail>;
  resolveEpisodeStream(
    episodeUrl: string,
    onProgress?: (stage: string) => void
  ): Promise<SourceEpisodeResolution>;
  resolveStoredEmbed(embedUrl: string): Promise<{
    mediaUrl: string;
    mediaType: "mp4" | "hls";
    headers: Record<string, string>;
  }>;
}

export type {
  SourceAnimeDetail,
  SourceAnimeListItem,
  SourceDiscoveryPage,
  SourceEpisodeListItem,
  SourceEpisodeResolution,
  SourceMirrorDescriptor,
};
