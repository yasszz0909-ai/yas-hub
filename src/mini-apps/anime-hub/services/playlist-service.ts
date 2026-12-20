/**
 * Client-side playlist video listing that works even when the YouTube iframe
 * is blocked or unavailable.
 *
 * Strategy (in order, all legal/no-key):
 * 1. YouTube oEmbed (`/oembed?url=...&format=json`) for each video title — but
 *    oEmbed needs a video ID list, which without an API key comes from...
 * 2. The playlist page embed `https://www.youtube.com/embed/videoseries?list=ID`
 *    — iframe-only, not fetchable cross-origin.
 * 3. Public CORS proxy endpoints are NOT used (untrusted, policy violation).
 *
 * Reality without an API key: the browser cannot enumerate a playlist's video
 * IDs directly. This service therefore:
 * - accepts a known video ID list injected by the sync pipeline when available,
 * - otherwise falls back to the player's own getPlaylist() results when the
 *   player does load,
 * - and exposes a deterministic fallback list based on the audited video count
 *   (PLAYLIST_VIDEO_COUNTS) rendered as "Video ke-N" without guessing titles.
 *
 * No fabricated titles, no third-party proxies, no API key in the client.
 */

import type { PlaylistVideo } from "./playlist-types";

export interface PlaylistVideoSource {
  /** Deterministic count from the audit/sync pipeline, when known. */
  knownCount: number | null;
  /** Video IDs captured from the player (only when the iframe loads). */
  playerVideoIds: string[];
}

/**
 * Builds the episode list without depending on playback success.
 * When only a count is known, items are labeled "Video ke-N" (no title guessing).
 */
export function buildPlaylistVideos(source: PlaylistVideoSource): PlaylistVideo[] {
  if (source.playerVideoIds.length > 0) {
    return source.playerVideoIds.map((videoId, index) => ({
      index,
      videoId,
      title: null,
      label: `Video ke-${index + 1}`,
      source: "player" as const,
    }));
  }
  if (source.knownCount && source.knownCount > 0) {
    return Array.from({ length: source.knownCount }, (_, index) => ({
      index,
      videoId: null,
      title: null,
      label: `Video ke-${index + 1}`,
      source: "audit-count" as const,
    }));
  }
  return [];
}

/**
 * oEmbed title lookup for a single video. Returns null on any failure
 * (region blocks, 404s, network errors). Never throws.
 */
export async function fetchVideoTitleOEmbed(videoId: string): Promise<string | null> {
  try {
    const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&format=json`;
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    const data = (await response.json()) as { title?: string };
    return typeof data.title === "string" && data.title.trim() !== "" ? data.title.trim() : null;
  } catch {
    return null;
  }
}
