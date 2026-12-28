export type ConvexPublicationStatus = "HIDDEN" | "COMING_SOON" | "PLAYABLE";
export type ConvexSourceStatus = "ONGOING" | "COMPLETED" | "UPCOMING";

export interface ConvexCatalogAnime {
  id: string;
  slug: string;
  title: string;
  titleAlt: string | null;
  synopsis: string | null;
  posterUrl: string | null;
  year: number | null;
  type: string | null;
  genres: string[];
  totalEpisodes: number | null;
  regularEpisodeCount?: number | null;
  verifiedEpisodeCount?: number | null;
  publicationStatus: ConvexPublicationStatus;
  sourceStatus: ConvexSourceStatus;
  firstAiredAt: number | null;
  lastEpisodeAt: number | null;
  updatedAt: number;
}

export interface ConvexEpisodeStream {
  id: string;
  quality: string;
  playbackMode?: "direct" | "embed";
  embedUrl?: string;
}

export interface ConvexCatalogEpisode {
  id: string;
  number?: number;
  episodeKey: string;
  title: string | null;
  isSpecial: boolean;
  verifiedAt: number | null;
  streams: ConvexEpisodeStream[];
}

export interface ConvexCatalogDetail {
  anime: ConvexCatalogAnime;
  episodes: ConvexCatalogEpisode[];
}
