export const ANIMEHUB_SOURCE = "otakudesu" as const;

export type AnimeSourceName = typeof ANIMEHUB_SOURCE;

export type SourceStatus = "ONGOING" | "COMPLETED" | "UPCOMING";

export type PublicationStatus = "HIDDEN" | "COMING_SOON" | "PLAYABLE";

export type VerificationStatus = "PENDING" | "VERIFIED" | "FAILED";

export type EpisodeKind = "regular" | "special";

export interface SourceAnimeListItem {
  source: AnimeSourceName;
  sourceId: string;
  sourceUrl: string;
  title: string;
  posterUrl: string | null;
  sourceStatus: SourceStatus;
  latestEpisodeLabel: string | null;
}

export interface SourceAnimeDetail extends SourceAnimeListItem {
  alternativeTitle: string | null;
  synopsis: string;
  type: string | null;
  year: number | null;
  totalEpisodes: number | null;
  genres: string[];
  episodes: SourceEpisodeListItem[];
}

export interface SourceEpisodeListItem {
  sourceId: string;
  sourceUrl: string;
  title: string;
  number: number;
  kind: EpisodeKind;
  airedAt: string | null;
}

export interface SourceMirrorDescriptor {
  id: number;
  index: number;
  quality: string;
  server: string;
  dataContent: string;
}

export interface ResolvedSourceStream {
  server: string;
  quality: string;
  mediaType: "mp4" | "hls";
  embedUrl: string;
  mediaUrl: string;
  headers: Record<string, string>;
  expiresAt: string | null;
}

export interface SourceDiscoveryPage {
  items: SourceAnimeListItem[];
  hasNextPage: boolean;
  page: number;
}

export interface SourceEpisodeResolution {
  embedUrl: string;
  mediaUrl: string;
  mediaType: "mp4" | "hls";
  quality: string;
  server: string;
  headers: Record<string, string>;
  expiresAt: string | null;
  bytesVerified: number;
}

export interface PublicationEpisodeFacts {
  number: number;
  kind: EpisodeKind;
  verificationStatus: VerificationStatus;
}

export interface PublicationDecision {
  status: PublicationStatus;
  reason: string;
}

export interface CatalogAnimeCard {
  id: string;
  slug: string;
  title: string;
  synopsis: string | null;
  posterUrl: string | null;
  type: string | null;
  year: number | null;
  sourceStatus: SourceStatus;
  publicationStatus: PublicationStatus;
  totalEpisodes: number | null;
  episodeCount: number;
  genres: string[];
}

export interface CatalogEpisode {
  id: string;
  number: number;
  kind: EpisodeKind;
  title: string | null;
  airedAt: string | null;
}

export interface CatalogAnimeDetail extends CatalogAnimeCard {
  alternativeTitle: string | null;
  episodes: CatalogEpisode[];
}
