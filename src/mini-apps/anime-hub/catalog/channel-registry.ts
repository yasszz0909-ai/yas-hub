/**
 * Channel registry and shared types for the AnimeHub source directory.
 * Kept JSON-import-free so server-side sync modules (and plain Node tests)
 * can import it without a JSON loader.
 */

export type SourceDirectoryStatus =
  | "VERIFIED"
  | "PENDING_REVIEW"
  | "UNAVAILABLE"
  | "REGION_RESTRICTED"
  | "EMBEDDING_RESTRICTED"
  | "BLOCKED"
  | "NON_ANIME";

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

export interface SourceDirectoryEntry {
  channelName: string;
  channelHandle: string;
  channelId: string;
  channelUrl: string;
  playlistId: string;
  playlistTitle: string;
  officialSourceUrl: string;
  totalVideos: number | null;
  availableVideos: number | null;
  matchedAnimeId: number | null;
  language: string;
  isAnime: boolean;
  status: SourceDirectoryStatus;
  region: string[] | null;
  regionStatus: string;
  embeddingStatus: "allowed" | "unknown" | "blocked";
  playbackStatus: string;
  discoverySource: string;
  notes: string;
}

export const OFFICIAL_YOUTUBE_CHANNELS = Object.freeze([
  {
    channelName: "Muse Indonesia",
    channelId: "UCxxnxya_32jcKj4yN1_kD7A",
    channelUrl: "https://www.youtube.com/@MuseIndonesia",
    identityVerifiedVia: "Halaman channel YouTube (judul & vanity URL) + oEmbed playlist resmi",
  },
  {
    channelName: "Ani-One Indonesia",
    channelId: "UCUn0hEbVJc273anl_0ozDMQ",
    channelUrl: "https://www.youtube.com/@AniOneID",
    identityVerifiedVia: "Halaman channel YouTube (judul & vanity URL)",
  },
  {
    channelName: "It's Anime powered by REMOW",
    channelId: "UCsj_CYajUSQ2ca8bYCMan9g",
    channelUrl: "https://www.youtube.com/@ItsAnimeJP",
    identityVerifiedVia: "Halaman channel YouTube (judul & vanity URL)",
  },
] as const);
