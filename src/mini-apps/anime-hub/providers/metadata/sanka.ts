/**
 * Sanka API boundary adapter (candidate replacement for Wajik) — DISABLED.
 *
 * Audit 2026-12-19 (see SANKA_API_AUDIT.md):
 * - Repository: https://github.com/SankaVollereii/Rest-Api-Anime-and-Comic (MIT license on code only).
 * - Base URL in README: https://www.sankavollerei.web.id (Cloudflare protected).
 * - README documents `/anime/:source/...` endpoints that scrape unofficial streaming
 *   sites (Otakudesu, Samehadaku, Kuraminime, Anoboy, etc.) and return third-party
 *   streaming/download links.
 * - Real requests: `/anime/kura/home` -> HTTP 503 (service disabled), `/anime/otakudesu/home`
 *   -> HTTP 403 "Plana AI Detector" (endpoint not found/protected), `/anime/samehadaku/home`
 *   -> HTTP 200 JSON from v1.samehadaku.si (unofficial scraped source).
 * - The MIT license on the API code does NOT grant redistribution rights for the
 *   scraped anime video. Yas-Hub policy forbids using unofficial streaming scrapers.
 *
 * Decision: Sanka is not eligible as a streaming provider. Metadata from scraped
 * unofficial sources is also not used. This module only documents the boundary and
 * always throws; no base URL is assumed to work.
 */

export const SANKA_REPO_URL =
  "https://github.com/SankaVollereii/Rest-Api-Anime-and-Comic";
export const SANKA_BASE_URL = "https://www.sankavollerei.web.id";

export const SANKA_DOCUMENTED_ENDPOINTS = Object.freeze([
  "GET /anime/:source/home",
  "GET /anime/:source/search/:query",
  "GET /anime/:source/detail/:slug",
  "GET /anime/:source/episode/:slug",
  "GET /anime/:source/genres",
  "GET /anime/:source/genre/:slug",
  "GET /comic/:source/home",
] as const);

export class SankaUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SankaUnavailableError";
  }
}

/** Sanka is intentionally not enabled. */
export function isSankaEnabled(): boolean {
  return false;
}

export function getSankaBaseUrl(): never {
  throw new SankaUnavailableError(
    "Sanka API tidak diaktifkan: sumber datanya men-scrape situs streaming tidak resmi dan endpoint publik tidak stabil (403/503)."
  );
}
