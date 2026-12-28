import { ConvexHttpClient } from "convex/browser";

/**
 * The deployment URL is public. Keep the environment variable for deployments
 * that point YasHub at a different collector database.
 */
export const ANIMEHUB_CONVEX_URL =
  process.env.NEXT_PUBLIC_CONVEX_URL?.trim() ||
  "https://expert-aardvark-101.convex.cloud";

export function getAnimeHubPlaybackToken(): string | null {
  return process.env.YASHUB_PLAYBACK_TOKEN?.trim() || null;
}

export function createAnimeHubServerClient(): ConvexHttpClient {
  return new ConvexHttpClient(ANIMEHUB_CONVEX_URL);
}
