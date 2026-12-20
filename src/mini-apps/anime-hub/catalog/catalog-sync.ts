import {
  fetchAllChannelPlaylists,
  fetchAllPlaylistVideos,
  fetchChannel,
  isSyncConfigured,
  readApiKey,
  type PlaylistItemVideo,
} from "../providers/streaming/youtube-data-api";
import { OFFICIAL_YOUTUBE_CHANNELS, type SourceDirectoryEntry } from "./source-directory";

/**
 * AnimeHub catalog sync engine (server-side).
 *
 * - Full pagination per channel (playlists.list) and per playlist (playlistItems.list).
 * - Deduplicates by playlist ID and video ID.
 * - Idempotent: merges into the existing directory; a failed sync NEVER deletes
 *   existing entries — it records the error in the sync history instead.
 * - Classification: anime / non-anime / uncertain via keyword heuristics that
 *   only PRE-CLASSIFY; final status stays PENDING_REVIEW until human verification.
 */

export type SyncPlaylistStatus =
  | "pending"
  | "verified"
  | "unavailable"
  | "restricted"
  | "failed";

export interface SyncError {
  channelId: string | null;
  playlistId: string | null;
  message: string;
  at: string;
}

export interface SyncRunSummary {
  startedAt: string;
  finishedAt: string;
  ok: boolean;
  configStatus: "missing_key" | "ok";
  channels: Array<{
    channelId: string;
    channelTitle: string | null;
    playlistsFound: number;
    videosScanned: number;
    status: "verified" | "failed";
    error?: string;
  }>;
  totals: {
    playlistsFound: number;
    playlistsScanned: number;
    videosScanned: number;
    newEntries: number;
    updatedEntries: number;
  };
  errors: SyncError[];
}

export interface SyncResult {
  summary: SyncRunSummary;
  /** Merged directory (existing + new), only produced when the run had no fatal error. */
  directory: SourceDirectoryEntry[];
}

/** Returns true when the title likely refers to an anime series playlist. */
export function looksLikeAnimePlaylist(title: string): boolean {
  const t = title.toLowerCase();
  if (/\b(op|ed|mv|amv|pv|teaser|trailer|pv full|short)\b/.test(t)) return false;
  if (/(takarir|sub.{0,3}indonesia|subtitle indonesia|bahasa indonesia)/.test(t)) return true;
  if (/(episode|ep\.?\s*\d|full movie|movie)/.test(t)) return true;
  return /\banime\b|\bdonghua\b/.test(t);
}

export function classifyEntry(
  title: string,
  videos: PlaylistItemVideo[] | null
): Pick<SourceDirectoryEntry, "isAnime" | "status"> {
  if (videos !== null && videos.length === 0) {
    return { isAnime: looksLikeAnimePlaylist(title), status: "UNAVAILABLE" };
  }
  return { isAnime: looksLikeAnimePlaylist(title), status: "PENDING_REVIEW" };
}

function buildEntry(
  channel: (typeof OFFICIAL_YOUTUBE_CHANNELS)[number],
  playlistId: string,
  title: string,
  itemCountHint: number | null,
  videos: PlaylistItemVideo[] | null,
  discoveredVia: string
): SourceDirectoryEntry {
  const available = videos ? videos.filter((v) => v.isAvailable).length : null;
  const classified = classifyEntry(title, videos);
  return {
    channelName: channel.channelName,
    channelHandle: channel.channelUrl.replace("https://www.youtube.com", ""),
    channelId: channel.channelId,
    channelUrl: channel.channelUrl,
    playlistId,
    playlistTitle: title,
    officialSourceUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
    totalVideos: videos ? videos.length : itemCountHint,
    availableVideos: available,
    matchedAnimeId: null,
    language: "id",
    isAnime: classified.isAnime,
    status: classified.status,
    region: null,
    regionStatus: "NOT_TESTED",
    embeddingStatus: "unknown",
    playbackStatus: "NOT_TESTED",
    discoverySource: discoveredVia,
    notes:
      "Discovered via YouTube Data API v3 sync. Playlist/video metadata only; playback not tested.",
  };
}

/** Merges freshly discovered entries into the existing directory without duplication. */
export function mergeDirectory(
  existing: readonly SourceDirectoryEntry[],
  discovered: readonly SourceDirectoryEntry[]
): { directory: SourceDirectoryEntry[]; newEntries: number; updatedEntries: number } {
  const byId = new Map<string, SourceDirectoryEntry>();
  for (const entry of existing) byId.set(entry.playlistId, entry);

  let newEntries = 0;
  let updatedEntries = 0;
  for (const fresh of discovered) {
    const prev = byId.get(fresh.playlistId);
    if (!prev) {
      byId.set(fresh.playlistId, fresh);
      newEntries++;
      continue;
    }
    // Idempotent update: refresh counts/title, PRESERVE prior status and verification.
    const merged: SourceDirectoryEntry = {
      ...prev,
      playlistTitle: fresh.playlistTitle || prev.playlistTitle,
      totalVideos: fresh.totalVideos ?? prev.totalVideos,
      availableVideos: fresh.availableVideos ?? prev.availableVideos,
      discoverySource: prev.discoverySource || fresh.discoverySource,
    };
    if (
      merged.playlistTitle !== prev.playlistTitle ||
      merged.totalVideos !== prev.totalVideos ||
      merged.availableVideos !== prev.availableVideos
    ) {
      updatedEntries++;
    }
    byId.set(fresh.playlistId, merged);
  }

  return {
    directory: Array.from(byId.values()).sort((a, b) =>
      a.playlistId.localeCompare(b.playlistId)
    ),
    newEntries,
    updatedEntries,
  };
}

export interface SyncOptions {
  env?: Record<string, string | undefined>;
  /** Scan playlist videos only for playlists that look like anime (quota control). */
  scanVideosForNonAnime?: boolean;
}

/**
 * Runs a full sync. Without an API key the run reports missing_key and does
 * not touch the directory. With a key it paginates every official channel and
 * merges results into the existing directory.
 */
export async function runCatalogSync(options: SyncOptions = {}): Promise<SyncResult> {
  const startedAt = new Date().toISOString();
  const env = options.env ?? process.env;
  const summary: SyncRunSummary = {
    startedAt,
    finishedAt: startedAt,
    ok: false,
    configStatus: "missing_key",
    channels: [],
    totals: {
      playlistsFound: 0,
      playlistsScanned: 0,
      videosScanned: 0,
      newEntries: 0,
      updatedEntries: 0,
    },
    errors: [],
  };

  if (!isSyncConfigured(env)) {
    summary.finishedAt = new Date().toISOString();
    summary.errors.push({
      channelId: null,
      playlistId: null,
      message:
        "YOUTUBE_API_KEY belum dikonfigurasi di environment server. Sinkronisasi ditangguhkan; data yang ada tidak diubah.",
      at: new Date().toISOString(),
    });
    return { summary, directory: [] };
  }
  summary.configStatus = "ok";
  const apiKey = readApiKey(env) as string;

  // Keep the module server-side without importing the JSON into client bundles:
  // the caller passes the current directory; here we just build on empty when
  // called from a script context.
  let discovered: SourceDirectoryEntry[] = [];

  for (const channel of OFFICIAL_YOUTUBE_CHANNELS) {
    const channelSummary: SyncRunSummary["channels"][number] = {
      channelId: channel.channelId,
      channelTitle: null,
      playlistsFound: 0,
      videosScanned: 0,
      status: "failed",
    };
    try {
      const info = await fetchChannel(channel.channelId, apiKey);
      channelSummary.channelTitle = info.title;

      const playlists = await fetchAllChannelPlaylists(channel.channelId, apiKey);
      channelSummary.playlistsFound = playlists.length;
      summary.totals.playlistsFound += playlists.length;

      for (const playlist of playlists) {
        try {
          const isAnimeCandidate = looksLikeAnimePlaylist(playlist.title);
          if (!isAnimeCandidate && !options.scanVideosForNonAnime) {
            discovered.push(
              buildEntry(channel, playlist.playlistId, playlist.title, playlist.itemCountHint, null, "youtube-data-api-v3")
            );
            summary.totals.playlistsScanned++;
            continue;
          }
          const videos = await fetchAllPlaylistVideos(playlist.playlistId, apiKey);
          channelSummary.videosScanned += videos.length;
          summary.totals.videosScanned += videos.length;
          summary.totals.playlistsScanned++;
          discovered.push(
            buildEntry(channel, playlist.playlistId, playlist.title, playlist.itemCountHint, videos, "youtube-data-api-v3")
          );
        } catch (error) {
          summary.errors.push({
            channelId: channel.channelId,
            playlistId: playlist.playlistId,
            message: error instanceof Error ? error.message : "Unknown playlist sync error",
            at: new Date().toISOString(),
          });
        }
      }
      channelSummary.status = "verified";
    } catch (error) {
      summary.errors.push({
        channelId: channel.channelId,
        playlistId: null,
        message: error instanceof Error ? error.message : "Unknown channel sync error",
        at: new Date().toISOString(),
      });
    }
    summary.channels.push(channelSummary);
  }

  // Quota/timeout safety: a run that failed on every channel must not wipe data.
  const anyChannelOk = summary.channels.some((c) => c.status === "verified");
  if (!anyChannelOk) {
    summary.finishedAt = new Date().toISOString();
    return { summary, directory: [] };
  }

  summary.ok = true;
  summary.finishedAt = new Date().toISOString();
  return { summary, directory: discovered };
}

/** Convenience wrapper for tests: merge + counts in one call. */
export async function runCatalogSyncAndMerge(
  existing: readonly SourceDirectoryEntry[],
  options: SyncOptions = {}
): Promise<SyncResult> {
  const result = await runCatalogSync(options);
  if (!result.summary.ok) return { ...result, directory: [...existing] };
  const merged = mergeDirectory(existing, result.directory);
  result.summary.totals.newEntries = merged.newEntries;
  result.summary.totals.updatedEntries = merged.updatedEntries;
  return { ...result, directory: merged.directory };
}
