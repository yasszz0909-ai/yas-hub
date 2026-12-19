import directoryData from "./source-directory.json";

/**
 * Source Directory — all publicly discovered playlists from the official anime
 * YouTube channels, independent from the Playable Catalog.
 *
 * A playlist recorded here is NOT necessarily playable. Each entry carries its
 * own status, region, embedding, and playback verification state.
 * Data collected 2026-12-19 via the real public channel playlists pages
 * (with pagination) and oEmbed / playlist page checks. YouTube Data API v3
 * discovery was not run because no YOUTUBE_API_KEY is configured.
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

export const SOURCE_DIRECTORY: readonly SourceDirectoryEntry[] = Object.freeze(
  directoryData as SourceDirectoryEntry[]
);

/** Anime playlists only (excludes non-anime playlists that were still counted in the audit). */
export function getAnimeSourceDirectory(): SourceDirectoryEntry[] {
  return SOURCE_DIRECTORY.filter((entry) => entry.isAnime);
}

export function getSourceDirectoryByPlaylistId(
  playlistId: string
): SourceDirectoryEntry | undefined {
  return SOURCE_DIRECTORY.find((entry) => entry.playlistId === playlistId);
}

export function getSourceDirectoryCounts() {
  const byChannel: Record<
    string,
    { total: number; anime: number; verified: number; pending: number; unavailable: number; regionRestricted: number; nonAnime: number }
  > = {};
  for (const entry of SOURCE_DIRECTORY) {
    const bucket = (byChannel[entry.channelName] ??= {
      total: 0,
      anime: 0,
      verified: 0,
      pending: 0,
      unavailable: 0,
      regionRestricted: 0,
      nonAnime: 0,
    });
    bucket.total++;
    if (!entry.isAnime) {
      bucket.nonAnime++;
      continue;
    }
    bucket.anime++;
    if (entry.status === "VERIFIED") bucket.verified++;
    else if (entry.status === "PENDING_REVIEW") bucket.pending++;
    else if (entry.status === "UNAVAILABLE") bucket.unavailable++;
    else if (entry.status === "REGION_RESTRICTED") bucket.regionRestricted++;
  }
  const overall = Object.values(byChannel).reduce(
    (acc, c) => ({
      total: acc.total + c.total,
      anime: acc.anime + c.anime,
      verified: acc.verified + c.verified,
      pending: acc.pending + c.pending,
      unavailable: acc.unavailable + c.unavailable,
      regionRestricted: acc.regionRestricted + c.regionRestricted,
      nonAnime: acc.nonAnime + c.nonAnime,
    }),
    { total: 0, anime: 0, verified: 0, pending: 0, unavailable: 0, regionRestricted: 0, nonAnime: 0 }
  );
  return { byChannel, overall };
}

/**
 * Builds separate verification statuses instead of one boolean `verified`.
 * `playback` is never marked verified without an actual IFrame Player test in
 * the target region.
 */
export function buildVerificationStatuses(params: {
  channelVerified: boolean;
  playlistVerified: boolean;
  metadataVerified: boolean;
  videoListVerified: boolean;
  regionVerified: boolean;
  embeddingVerified: boolean;
  playbackVerified: boolean;
  licenseVerified: boolean;
}): VerificationStatuses {
  const v = (ok: boolean, tested = true): VerificationState =>
    ok ? "verified" : tested ? "pending" : "not_tested";
  return {
    CHANNEL_VERIFIED: v(params.channelVerified),
    PLAYLIST_VERIFIED: v(params.playlistVerified),
    METADATA_VERIFIED: v(params.metadataVerified),
    VIDEO_LIST_VERIFIED: v(params.videoListVerified),
    REGION_VERIFIED: v(params.regionVerified, false),
    EMBEDDING_VERIFIED: v(params.embeddingVerified, false),
    PLAYBACK_VERIFIED: v(params.playbackVerified, false),
    LICENSE_VERIFIED: v(params.licenseVerified),
  };
}
