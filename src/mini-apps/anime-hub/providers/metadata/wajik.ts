/**
 * Wajik Anime API adapter (optional, disabled by default).
 *
 * Repository: https://github.com/wajik45/wajik-anime-api
 *
 * Audit result (2026-12-19):
 * - Wajik is a self-hosted Express server (default http://localhost:3001). The repository
 *   publishes no public hosted base URL, and app.config.ts only sets PORT and sourceUrl.
 * - It scrapes unofficial streaming sites (otakudesu, kuramanime, oploverz) whose domains
 *   change often. Routes read from the repo:
 *     /otakudesu/{home,ongoing,completed,anime,search,genre/:genreId,anime/:animeId,
 *                episode/:episodeId,server/:serverId}
 *     /kuramanime/{home,anime,schedule,properties/:type,:type/:id,anime/:id/:slug,
 *                  episode/:animeId/:animeSlug/:episodeId}
 *     /oploverz/{home,anime,anime/:animeId,episode/:episodeId,search}
 * - Returned video "servers" are iframes from external hosts with no verifiable license.
 *   Yas-Hub policy forbids illegal scrapers, so Wajik is NEVER used for metadata or streaming
 *   in AnimeHub production. No replacement/mock API is created.
 *
 * This module only exists so the provider boundary is explicit and ready if a licensed,
 * hosted source becomes available with approval.
 */

export type WajikSource = "otakudesu" | "kuramanime" | "oploverz";

export const WAJIK_KNOWN_ROUTES: Readonly<Record<WajikSource, readonly string[]>> = Object.freeze({
  otakudesu: Object.freeze([
    "/otakudesu/home",
    "/otakudesu/schedule",
    "/otakudesu/anime",
    "/otakudesu/ongoing",
    "/otakudesu/completed",
    "/otakudesu/genre",
    "/otakudesu/search",
    "/otakudesu/anime/:animeId",
    "/otakudesu/episode/:episodeId",
  ]),
  kuramanime: Object.freeze([
    "/kuramanime/home",
    "/kuramanime/anime",
    "/kuramanime/schedule",
    "/kuramanime/anime/:animeId/:animeSlug",
    "/kuramanime/episode/:animeId/:animeSlug/:episodeId",
  ]),
  oploverz: Object.freeze([
    "/oploverz/home",
    "/oploverz/anime",
    "/oploverz/anime/:animeId",
    "/oploverz/episode/:episodeId",
    "/oploverz/search",
  ]),
});

export class WajikUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WajikUnavailableError";
  }
}

/** Wajik is intentionally not configured. Always unavailable unless explicitly enabled later. */
export function isWajikConfigured(): boolean {
  return false;
}

export function getWajikBaseUrl(): never {
  throw new WajikUnavailableError(
    "Wajik Anime API tidak tersedia: tidak ada endpoint publik, hanya server self-hosted yang melakukan scraping situs tidak resmi."
  );
}
