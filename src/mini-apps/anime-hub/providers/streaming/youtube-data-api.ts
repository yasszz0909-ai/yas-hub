/**
 * Server-only YouTube Data API v3 adapter for AnimeHub catalog sync.
 *
 * This module is NEVER imported by client code. The API key is read from the
 * server-only environment (YOUTUBE_API_KEY or YOUTUBE_DATA_API_KEY). When no
 * key is configured the adapter reports a "missing_key" state and the caller
 * must degrade gracefully — no placeholder keys, no fabricated results.
 *
 * Docs: https://developers.google.com/youtube/v3/docs/
 */

export const YOUTUBE_DATA_API_BASE = "https://www.googleapis.com/youtube/v3";

export const YOUTUBE_API_KEY_ENV_VARS = [
  "YOUTUBE_API_KEY",
  "YOUTUBE_DATA_API_KEY",
] as const;

const REQUEST_TIMEOUT_MS = 15000;
const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 800;

export class YouTubeApiError extends Error {
  readonly status: number;
  readonly reason: string | null;
  constructor(message: string, status: number, reason: string | null = null) {
    super(message);
    this.name = "YouTubeApiError";
    this.status = status;
    this.reason = reason;
  }
}

export function readApiKey(env: Record<string, string | undefined>): string | null {
  for (const name of YOUTUBE_API_KEY_ENV_VARS) {
    const value = env[name];
    if (typeof value === "string" && value.trim().length > 10) return value.trim();
  }
  return null;
}

export function isSyncConfigured(env: Record<string, string | undefined>): boolean {
  return readApiKey(env) !== null;
}

interface ApiPart {
  items?: Array<Record<string, unknown>>;
  nextPageToken?: string;
  pageInfo?: { totalResults?: number };
  error?: { code?: number; message?: string; errors?: Array<{ reason?: string }> };
}

async function apiGet(
  path: string,
  params: Record<string, string>,
  apiKey: string
): Promise<ApiPart> {
  const url = new URL(`${YOUTUBE_DATA_API_BASE}${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set("key", apiKey);

  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (response.status === 429 || response.status >= 500) {
        lastError = new YouTubeApiError(
          `YouTube API HTTP ${response.status}`,
          response.status
        );
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, RETRY_BASE_DELAY_MS * 2 ** attempt));
          continue;
        }
        throw lastError;
      }
      if (!response.ok) {
        let message = `YouTube API HTTP ${response.status}`;
        let reason: string | null = null;
        try {
          const body = (await response.json()) as ApiPart;
          message = body.error?.message || message;
          reason = body.error?.errors?.[0]?.reason ?? null;
        } catch {
          // Body was not JSON; keep the HTTP status message.
        }
        throw new YouTubeApiError(message, response.status, reason);
      }
      return (await response.json()) as ApiPart;
    } catch (error) {
      if (error instanceof YouTubeApiError) throw error;
      if (error instanceof DOMException && error.name === "AbortError") {
        lastError = new YouTubeApiError("Permintaan YouTube API habis waktu", 408);
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, RETRY_BASE_DELAY_MS * 2 ** attempt));
          continue;
        }
        throw lastError;
      }
      throw new YouTubeApiError("Gagal menghubungi YouTube API", 0);
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError ?? new YouTubeApiError("Permintaan YouTube API gagal", 0);
}

export interface ChannelInfo {
  channelId: string;
  title: string;
  handle: string | null;
  playlistCount: number;
}

/** channels.list — verifies channel identity by ID (never by handle alone). */
export async function fetchChannel(channelId: string, apiKey: string): Promise<ChannelInfo> {
  const data = await apiGet(
    "/channels",
    { part: "id,snippet,contentDetails", id: channelId, maxResults: "1" },
    apiKey
  );
  const item = data.items?.[0];
  const title = (item?.snippet as { title?: string } | undefined)?.title;
  if (!item || !title) throw new YouTubeApiError(`Channel ${channelId} tidak ditemukan`, 404);
  return {
    channelId,
    title,
    handle: null,
    playlistCount: 0,
  };
}

export interface PlaylistSummary {
  playlistId: string;
  channelId: string;
  title: string;
  itemCountHint: number | null;
}

/** playlists.list — one page of a channel's public playlists. */
export async function fetchChannelPlaylistsPage(
  channelId: string,
  pageToken: string | undefined,
  apiKey: string
): Promise<{ playlists: PlaylistSummary[]; nextPageToken: string | undefined }> {
  const params: Record<string, string> = {
    part: "snippet,contentDetails",
    channelId,
    maxResults: "50",
  };
  if (pageToken) params.pageToken = pageToken;
  const data = await apiGet("/playlists", params, apiKey);

  const playlists = (data.items ?? [])
    .map((item) => {
      const playlistId = typeof item.id === "string" ? item.id : null;
      const snippet = item.snippet as { title?: string; channelId?: string } | undefined;
      const contentDetails = item.contentDetails as { itemCount?: number } | undefined;
      if (!playlistId || !snippet?.title) return null;
      return {
        playlistId,
        channelId: snippet.channelId || channelId,
        title: snippet.title,
        itemCountHint: typeof contentDetails?.itemCount === "number" ? contentDetails.itemCount : null,
      } satisfies PlaylistSummary;
    })
    .filter((p): p is PlaylistSummary => p !== null);

  return { playlists, nextPageToken: data.nextPageToken };
}

export interface PlaylistItemVideo {
  videoId: string;
  title: string | null;
  position: number;
  isAvailable: boolean;
}

/** playlistItems.list — one page of a playlist's videos. */
export async function fetchPlaylistItemsPage(
  playlistId: string,
  pageToken: string | undefined,
  apiKey: string
): Promise<{ videos: PlaylistItemVideo[]; nextPageToken: string | undefined }> {
  const params: Record<string, string> = {
    part: "snippet,status",
    playlistId,
    maxResults: "50",
  };
  if (pageToken) params.pageToken = pageToken;

  const data = await apiGet("/playlistItems", params, apiKey);
  const videos = (data.items ?? [])
    .map((item, index) => {
      const snippet = item.snippet as {
        title?: string;
        resourceId?: { videoId?: string };
        position?: number;
      } | undefined;
      const status = item.status as { privacyStatus?: string } | undefined;
      const videoId = snippet?.resourceId?.videoId;
      if (!videoId) return null;
      return {
        videoId,
        title: snippet?.title || null,
        position: typeof snippet?.position === "number" ? snippet.position : index,
        isAvailable:
          snippet?.title !== "Private video" &&
          snippet?.title !== "Deleted video" &&
          status?.privacyStatus !== "private",
      } satisfies PlaylistItemVideo;
    })
    .filter((v): v is PlaylistItemVideo => v !== null);

  return { videos, nextPageToken: data.nextPageToken };
}

/** Collects every page of a channel's public playlists (pagination until token exhausted). */
export async function fetchAllChannelPlaylists(
  channelId: string,
  apiKey: string,
  options?: { maxPages?: number }
): Promise<PlaylistSummary[]> {
  const maxPages = Math.max(1, options?.maxPages ?? 40);
  const all: PlaylistSummary[] = [];
  const seen = new Set<string>();
  let token: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const result = await fetchChannelPlaylistsPage(channelId, token, apiKey);
    for (const playlist of result.playlists) {
      if (seen.has(playlist.playlistId)) continue;
      seen.add(playlist.playlistId);
      all.push(playlist);
    }
    if (!result.nextPageToken) break;
    token = result.nextPageToken;
  }
  return all;
}

/** Collects every page of a playlist's videos (pagination until token exhausted). */
export async function fetchAllPlaylistVideos(
  playlistId: string,
  apiKey: string,
  options?: { maxPages?: number }
): Promise<PlaylistItemVideo[]> {
  const maxPages = Math.max(1, options?.maxPages ?? 40);
  const all: PlaylistItemVideo[] = [];
  const seen = new Set<string>();
  let token: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const result = await fetchPlaylistItemsPage(playlistId, token, apiKey);
    for (const video of result.videos) {
      if (seen.has(video.videoId)) continue;
      seen.add(video.videoId);
      all.push(video);
    }
    if (!result.nextPageToken) break;
    token = result.nextPageToken;
  }
  return all;
}
