import type {
  AnimeDetail,
  AnimeListFilters,
  AnimeListResult,
  AnimeListSort,
  MetadataProvider,
} from "../types";

export type {
  AnimeDetail,
  AnimeListFilters,
  AnimeListResult,
  AnimeListSort,
  MetadataProvider,
};
import { readCache, writeCache } from "../utils/cache";
import {
  fetchAniListCatalog,
  fetchAniListDetail,
  fetchAniListList,
} from "../providers/metadata/anilist";
import { fetchJikanDetail, fetchJikanList } from "../providers/metadata/jikan";
import { fetchKitsuList, fetchKitsuDetail } from "../providers/metadata/kitsu";
import { isTmdbEnabled, searchTmdbAnime, fetchTmdbDetail } from "../providers/metadata/tmdb";
import { mergeAnimeMetadata } from "./metadata-merge";
import { getVerifiedCatalogIds, getVerifiedPlayableEntry, isResolverVerified } from "../catalog/playable-catalog";

/**
 * Metadata service: AniList primary, Jikan fallback, Kitsu third fallback,
 * localStorage cache with TTL (6-12h, default 8h).
 * Deduplicates in-flight requests with the same cache key.
 */

const inFlight = new Map<string, Promise<unknown>>();

function dedupe<T>(key: string, task: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = task().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, promise);
  return promise;
}

function stableKey(parts: Array<string | number | undefined | null>): string {
  return parts
    .map((p) => (p === undefined || p === null || p === "" ? "_" : String(p).trim().toLowerCase()))
    .join("|");
}

function listCacheKey(prefix: string, filters: AnimeListFilters, page: number, sort: AnimeListSort): string {
  return `${prefix}:${stableKey([filters.query, filters.genre, filters.status, filters.year, page, sort])}`;
}

async function fetchListWithFallback(
  cacheKey: string,
  options: {
    page: number;
    perPage: number;
    filters: AnimeListFilters;
    sort: AnimeListSort;
    jikanOrderBy: "members" | "score" | "start_date";
  }
): Promise<AnimeListResult> {
  // Cache keys include the provider so a fallback never masquerades as AniList data.
  const primaryKey = `${cacheKey}:anilist`;
  const jikanKey = `${cacheKey}:jikan`;
  const kitsuKey = `${cacheKey}:kitsu`;
  const cached = readCache<AnimeListResult>(primaryKey);
  if (cached && Array.isArray(cached.items)) return cached;

  return dedupe(primaryKey, async () => {
    // Re-check after awaiting another identical in-flight request.
    const cachedAgain = readCache<AnimeListResult>(primaryKey);
    if (cachedAgain && Array.isArray(cachedAgain.items)) return cachedAgain;

    try {
      const result = await fetchAniListList({
        page: options.page,
        perPage: options.perPage,
        search: options.filters.query,
        genre: options.filters.genre,
        status: options.filters.status,
        year: options.filters.year,
        sort: options.sort,
      });
      writeCache(primaryKey, result);
      return result;
    } catch (primaryError) {
      const cachedJikan = readCache<AnimeListResult>(jikanKey);
      if (cachedJikan && Array.isArray(cachedJikan.items) && cachedJikan.items.length > 0) {
        return cachedJikan;
      }
      try {
        const result = await fetchJikanList({
          page: options.page,
          limit: options.perPage,
          search: options.filters.query,
          status: options.filters.status,
          year: options.filters.year,
          orderBy: options.jikanOrderBy,
        });
        if (result.items.length > 0) {
          writeCache(jikanKey, result);
          return result;
        }
      } catch {
        // Jikan failed; fall through to Kitsu.
      }
      // Third fallback: Kitsu (public JSON:API, no key). Only used when it returns results.
      const cachedKitsu = readCache<AnimeListResult>(kitsuKey);
      if (cachedKitsu && Array.isArray(cachedKitsu.items) && cachedKitsu.items.length > 0) {
        return cachedKitsu;
      }
      try {
        const result = await fetchKitsuList({
          search: options.filters.query,
          page: options.page,
          limit: options.perPage,
        });
        if (result.items.length > 0) {
          writeCache(kitsuKey, result);
          return result;
        }
      } catch {
        // All providers failed; rethrow the primary error below.
      }
      throw primaryError instanceof Error ? primaryError : new Error("Gagal memuat metadata anime");
    }
  });
}

/**
 * Main catalog feed: semua anime dari AniList dengan pagination.
 * Anime yang memiliki sumber streaming resmi terverifikasi ditandai melalui
 * getStreamingStatusForAnime() di sisi klien. Tidak difilter ke hanya 11 judul
 * verified — katalog menampilkan semua yang tersedia di AniList.
 */
export async function fetchCatalogAnime(
  sort: AnimeListSort = "TRENDING_DESC",
  page = 1,
  perPage = 24,
  filters?: AnimeListFilters
): Promise<AnimeListResult> {
  const cacheKey = `catalog:${sort}:${page}:${perPage}:${JSON.stringify(filters ?? {})}`;
  const cached = readCache<AnimeListResult>(cacheKey);
  if (cached && Array.isArray(cached.items)) return cached;

  return dedupe(cacheKey, async () => {
    try {
      const result = await fetchAniListList({
        page,
        perPage,
        search: filters?.query,
        genre: filters?.genre,
        status: filters?.status,
        year: filters?.year,
        season: filters?.season,
        sort,
      });
      writeCache(cacheKey, result);
      return result;
    } catch (error) {
      throw error instanceof Error ? error : new Error("Gagal memuat katalog anime dari AniList");
    }
  });
}

/**
 * Dapatkan hanya ID anime yang sudah memiliki sumber streaming terverifikasi.
 * Digunakan untuk membedakan tombol "Tonton" dari anime yang hanya metadata-only.
 */
export function getPlayableCatalogIds(): number[] {
  return getVerifiedCatalogIds();
}

/**
 * Periksa apakah sebuah anime memiliki sumber streaming yang terverifikasi dan dapat diputar.
 */
export function isAnimePlayable(provider: MetadataProvider, id: number): boolean {
  return Boolean(getVerifiedPlayableEntry(provider, id)) || isResolverVerified(id);
}

export function fetchTrendingAnime(page = 1, perPage = 24): Promise<AnimeListResult> {
  return fetchListWithFallback(
    listCacheKey("list-trending", {}, page, "TRENDING_DESC"),
    {
      page,
      perPage,
      filters: {},
      sort: "TRENDING_DESC",
      jikanOrderBy: "members",
    }
  );
}

export function fetchPopularAnime(page = 1, perPage = 24): Promise<AnimeListResult> {
  return fetchListWithFallback(
    listCacheKey("list-popular", {}, page, "POPULARITY_DESC"),
    {
      page,
      perPage,
      filters: {},
      sort: "POPULARITY_DESC",
      jikanOrderBy: "members",
    }
  );
}

export function fetchRecentAnime(year?: number, page = 1, perPage = 24): Promise<AnimeListResult> {
  const targetYear = typeof year === "number" ? year : new Date().getFullYear();
  return fetchListWithFallback(
    listCacheKey("list-recent", { year: targetYear }, page, "START_DATE_DESC"),
    {
      page,
      perPage,
      filters: { year: targetYear },
      sort: "START_DATE_DESC",
      jikanOrderBy: "start_date",
    }
  );
}

export function searchAnime(filters: AnimeListFilters, page = 1, perPage = 24): Promise<AnimeListResult> {
  return fetchListWithFallback(
    listCacheKey("search", filters, page, "POPULARITY_DESC"),
    {
      page,
      perPage,
      filters,
      sort: "POPULARITY_DESC",
      jikanOrderBy: "members",
    }
  );
}

/**
 * Fetch anime by season/year from AniList (gratis, tanpa API key).
 * season: WINTER | SPRING | SUMMER | FALL
 */
export async function fetchSeasonAnime(
  year: number,
  season: "WINTER" | "SPRING" | "SUMMER" | "FALL",
  page = 1,
  perPage = 24
): Promise<AnimeListResult> {
  const cacheKey = `season:${year}:${season}:${page}:${perPage}`;
  const cached = readCache<AnimeListResult>(cacheKey);
  if (cached && Array.isArray(cached.items)) return cached;

  return dedupe(cacheKey, async () => {
    try {
      const result = await fetchAniListList({
        page,
        perPage,
        season: season as "WINTER" | "SPRING" | "SUMMER" | "FALL",
        year: year,
        sort: "POPULARITY_DESC",
      });
      writeCache(cacheKey, result);
      return result;
    } catch (error) {
      throw error instanceof Error ? error : new Error("Gagal memuat data musim AniList");
    }
  });
}

/**
 * Anime yang sedang tayang (ongoing) dari AniList, dengan pagination.
 */
export async function fetchOngoingAnime(page = 1, perPage = 24): Promise<AnimeListResult> {
  return fetchListWithFallback(
    listCacheKey("list-ongoing", {}, page, "TRENDING_DESC"),
    {
      page,
      perPage,
      filters: { status: "ongoing" },
      sort: "TRENDING_DESC",
      jikanOrderBy: "members",
    }
  );
}

export function hasActiveFilters(filters: AnimeListFilters): boolean {
  return Boolean(filters.query?.trim() || filters.genre || filters.status || filters.year);
}

async function enrichAniListDetail(detail: AnimeDetail): Promise<AnimeDetail> {
  // Only attempt enrichment when at least one complement-worthy field is missing.
  const needsEnrichment =
    detail.duration === undefined ||
    !detail.trailer ||
    !detail.studios ||
    detail.studios.length === 0 ||
    !detail.episodesList ||
    !detail.releaseSchedule ||
    !detail.bannerImage;
  if (!needsEnrichment) return detail;

  let merged = detail;
  // Jikan complement (best-effort).
  try {
    const search = await fetchJikanList({ search: detail.title, limit: 5 });
    const candidate =
      search.items.find((i) => i.title?.toLowerCase() === detail.title.toLowerCase()) ??
      search.items[0];
    if (candidate) {
      const jikanDetail = await fetchJikanDetail(candidate.id);
      merged = mergeAnimeMetadata(merged, jikanDetail);
    }
  } catch {
    // Ignore complement failures.
  }
  // Kitsu complement (best-effort).
  try {
    const search = await fetchKitsuList({ search: detail.title, limit: 5 });
    const candidate = search.items[0];
    if (candidate) {
      const kitsuDetail = await fetchKitsuDetail(candidate.id);
      merged = mergeAnimeMetadata(merged, kitsuDetail);
    }
  } catch {
    // Ignore complement failures.
  }
  // TMDB complement (best-effort, only when configured).
  if (isTmdbEnabled()) {
    try {
      const tmdbId = await searchTmdbAnime(detail.title);
      if (tmdbId) {
        const tmdbDetail = await fetchTmdbDetail(tmdbId);
        merged = mergeAnimeMetadata(merged, tmdbDetail);
      }
    } catch {
      // Ignore complement failures.
    }
  }
  return merged;
}

export async function fetchAnimeDetail(provider: MetadataProvider, id: number): Promise<AnimeDetail> {
  const cacheKey = `detail:${provider}:${id}`;
  const cached = readCache<AnimeDetail>(cacheKey);
  if (cached && typeof cached.id === "number") return cached;

  return dedupe(cacheKey, async () => {
    const cachedAgain = readCache<AnimeDetail>(cacheKey);
    if (cachedAgain && typeof cachedAgain.id === "number") return cachedAgain;

    let detail: AnimeDetail;
    if (provider === "jikan") {
      detail = await fetchJikanDetail(id);
    } else if (provider === "kitsu") {
      detail = await fetchKitsuDetail(id);
    } else if (provider === "tmdb") {
      detail = await fetchTmdbDetail(id);
    } else {
      detail = await fetchAniListDetail(id);
      // Enrich AniList detail with complement providers (best-effort, never override).
      detail = await enrichAniListDetail(detail);
    }
    writeCache(cacheKey, detail);
    return detail;
  });
}
