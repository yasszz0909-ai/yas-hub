import type {
  AnimeDetail,
  AnimeListFilters,
  AnimeListResult,
  AnimeListSort,
  MetadataProvider,
} from "../types";
import { readCache, writeCache } from "../utils/cache";
import { fetchAniListDetail, fetchAniListList } from "../providers/metadata/anilist";
import { fetchJikanDetail, fetchJikanList } from "../providers/metadata/jikan";

/**
 * Metadata service: AniList primary, Jikan fallback, localStorage cache with TTL (6-12h, default 8h).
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
  const cached = readCache<AnimeListResult>(cacheKey);
  if (cached && Array.isArray(cached.items)) return cached;

  return dedupe(cacheKey, async () => {
    // Re-check after awaiting another identical in-flight request.
    const cachedAgain = readCache<AnimeListResult>(cacheKey);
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
      writeCache(cacheKey, result);
      return result;
    } catch (primaryError) {
      try {
        const result = await fetchJikanList({
          page: options.page,
          limit: options.perPage,
          search: options.filters.query,
          status: options.filters.status,
          year: options.filters.year,
          orderBy: options.jikanOrderBy,
        });
        writeCache(cacheKey, result);
        return result;
      } catch {
        throw primaryError instanceof Error ? primaryError : new Error("Gagal memuat metadata anime");
      }
    }
  });
}

export function fetchTrendingAnime(page = 1): Promise<AnimeListResult> {
  return fetchListWithFallback(
    listCacheKey("list-trending", {}, page, "TRENDING_DESC"),
    {
      page,
      perPage: 12,
      filters: {},
      sort: "TRENDING_DESC",
      jikanOrderBy: "members",
    }
  );
}

export function fetchPopularAnime(page = 1): Promise<AnimeListResult> {
  return fetchListWithFallback(
    listCacheKey("list-popular", {}, page, "POPULARITY_DESC"),
    {
      page,
      perPage: 12,
      filters: {},
      sort: "POPULARITY_DESC",
      jikanOrderBy: "members",
    }
  );
}

export function fetchRecentAnime(year?: number): Promise<AnimeListResult> {
  const targetYear = typeof year === "number" ? year : new Date().getFullYear();
  return fetchListWithFallback(
    listCacheKey("list-recent", { year: targetYear }, 1, "START_DATE_DESC"),
    {
      page: 1,
      perPage: 12,
      filters: { year: targetYear },
      sort: "START_DATE_DESC",
      jikanOrderBy: "start_date",
    }
  );
}

export function searchAnime(filters: AnimeListFilters, page = 1): Promise<AnimeListResult> {
  return fetchListWithFallback(
    listCacheKey("search", filters, page, "POPULARITY_DESC"),
    {
      page,
      perPage: 18,
      filters,
      sort: "POPULARITY_DESC",
      jikanOrderBy: "members",
    }
  );
}

export function hasActiveFilters(filters: AnimeListFilters): boolean {
  return Boolean(filters.query?.trim() || filters.genre || filters.status || filters.year);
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
    } else {
      try {
        detail = await fetchAniListDetail(id);
      } catch (error) {
        // Jikan uses MyAnimeList ids, so it cannot be used as an id-compatible fallback here.
        throw error;
      }
    }
    writeCache(cacheKey, detail);
    return detail;
  });
}
