/**
 * Client-side playlist video listing that works even when the YouTube iframe
 * is blocked or unavailable.
 *
 * Reality without an API key: the browser cannot enumerate a playlist's video
 * IDs directly. This service therefore:
 * - accepts a known video ID list captured from the player when it loads,
 * - otherwise falls back to the audited/synced video count rendered as
 *   "Video ke-N" without guessing titles.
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
