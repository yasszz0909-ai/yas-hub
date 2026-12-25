import type {
  Anime,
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
  fetchAniListDetail,
  fetchAniListList,
} from "../providers/metadata/anilist";
import { fetchTenraiDetail, fetchTenraiList } from "../providers/metadata/tenrai";
import { fetchKitsuList, fetchKitsuDetail } from "../providers/metadata/kitsu";
import {
  isTmdbEnabled,
  searchTmdbAnime,
  fetchTmdbDetail,
  fetchTmdbList,
} from "../providers/metadata/tmdb";
import {
  animeTitleKeys,
  mergeAnimeMetadata,
  mergeProviderAnimeLists,
  normalizeTitleKey,
  prioritizePrimaryAnime,
  type ProviderListPage,
} from "./metadata-merge";
import { getVerifiedCatalogIds, getVerifiedPlayableEntry, isResolverVerified } from "../catalog/playable-catalog";

/**
 * Metadata service: menggabungkan AniList (utama), Tenrai, Kitsu, dan TMDB
 * (bila dikonfigurasi). AniList tetap menjadi identitas utama untuk verifikasi
 * streaming. Cache localStorage dengan TTL (6-12 jam, default 8 jam).
 * Permintaan identik yang berjalan bersamaan digabung (dedupe).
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
  return `${prefix}:${stableKey([filters.query, filters.genre, filters.status, filters.year, filters.season, page, sort])}`;
}

interface CombinedListOptions {
  page: number;
  perPage: number;
  filters: AnimeListFilters;
  sort: AnimeListSort;
  tenraiOrderBy: "members" | "score" | "start_date";
}

/**
 * Ambil daftar dari beberapa provider sekaligus (paralel), lalu gabungkan,
 * satukan duplikat, dan potong sesuai perPage. Provider yang gagal tidak
 * menggagalkan provider lain.
 */
async function fetchCombinedList(cacheKey: string, options: CombinedListOptions): Promise<AnimeListResult> {
  const mergedKey = `${cacheKey}:merged:v2`;
  const cached = readCache<AnimeListResult>(mergedKey);
  if (cached && Array.isArray(cached.items)) return cached;

  return dedupe(mergedKey, async () => {
    const cachedAgain = readCache<AnimeListResult>(mergedKey);
    if (cachedAgain && Array.isArray(cachedAgain.items)) return cachedAgain;

    const { page, perPage, filters, sort } = options;
    const query = filters.query?.trim() || undefined;
    const genre = filters.genre?.trim() || undefined;
    const errors: unknown[] = [];

    const runProvider = async (
      provider: MetadataProvider,
      task: () => Promise<AnimeListResult>
    ): Promise<ProviderListPage> => {
      try {
        const result = await task();
        return {
          provider,
          items: result.items,
          hasNextPage: result.hasNextPage,
        };
      } catch (error) {
        errors.push(error);
        throw error;
      }
    };

    const tasks: Array<Promise<ProviderListPage>> = [
      runProvider("anilist", () =>
        fetchAniListList({
          page,
          perPage,
          search: query,
          genre,
          status: filters.status,
          year: filters.year,
          season: filters.season,
          sort,
        })
      ),
      runProvider("tenrai", () =>
        fetchTenraiList({
          page,
          limit: perPage,
          search: query,
          genre,
          status: filters.status,
          year: filters.year,
          season: filters.season,
          orderBy: options.tenraiOrderBy,
        })
      ),
    ];

    // Kitsu belum punya pemetaan genre yang andal; lewati saat filter genre aktif
    // agar hasilnya tidak melanggar filter.
    if (!genre) {
      tasks.push(
        runProvider("kitsu", () =>
          fetchKitsuList({
            search: query,
            page,
            limit: perPage,
            status: filters.status,
            year: filters.year,
            season: filters.season,
            sort: query ? undefined : sort === "START_DATE_DESC" ? "-startDate" : "-userCount",
          })
        )
      );
    }

    // TMDB hanya punya pencarian yang cocok untuk filter teks.
    if (isTmdbEnabled() && query) {
      tasks.push(
        runProvider("tmdb", () =>
          fetchTmdbList({
            query,
            page,
            limit: perPage,
          })
        )
      );
    }

    const settled = await Promise.allSettled(tasks);
    const pages = settled
      .filter((entry): entry is PromiseFulfilledResult<ProviderListPage> => entry.status === "fulfilled")
      .map((entry) => entry.value);

    if (pages.length === 0) {
      const firstError = errors[0];
      throw firstError instanceof Error ? firstError : new Error("Gagal memuat metadata anime");
    }

    // AniList menentukan daftar dan urutan. Tenrai/Kitsu/TMDB hanya mengaya
    // metadata judul AniList; item lain dipakai untuk mengisi sisa slot atau
    // saat AniList tidak mengembalikan hasil.
    const anilistPage = pages.find((p) => p.provider === "anilist");
    const merged =
      anilistPage && anilistPage.items.length > 0
        ? prioritizePrimaryAnime(
            anilistPage,
            pages.filter((p) => p.provider !== "anilist"),
            perPage
          )
        : mergeProviderAnimeLists(pages, perPage);
    const result: AnimeListResult = {
      items: merged.items,
      page,
      hasNextPage: merged.hasNextPage,
      source: pages.find((p) => p.items.length > 0)?.provider ?? pages[0].provider,
      sources: merged.sources,
    };
    writeCache(mergedKey, result);
    return result;
  });
}

/**
 * Main catalog feed: gabungan AniList + Tenrai + Kitsu (+ TMDB saat pencarian
 * dan dikonfigurasi). AniList tetap jadi prioritas utama saat duplikat.
 */
export async function fetchCatalogAnime(
  sort: AnimeListSort = "TRENDING_DESC",
  page = 1,
  perPage = 24,
  filters?: AnimeListFilters
): Promise<AnimeListResult> {
  const safeFilters = filters ?? {};
  const cacheKey = `catalog:${sort}:${page}:${perPage}:${JSON.stringify(safeFilters)}`;
  return fetchCombinedList(cacheKey, {
    page,
    perPage,
    filters: safeFilters,
    sort,
    tenraiOrderBy: sort === "START_DATE_DESC" ? "start_date" : "members",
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
 * Peta verifikasi dikunci dengan ID AniList, jadi provider lain tidak dianggap playable.
 */
export function isAnimePlayable(provider: MetadataProvider, id: number): boolean {
  if (provider !== "anilist") return false;
  return Boolean(getVerifiedPlayableEntry(provider, id)) || isResolverVerified(id);
}

export function fetchTrendingAnime(page = 1, perPage = 24): Promise<AnimeListResult> {
  return fetchCombinedList(
    listCacheKey("list-trending", {}, page, "TRENDING_DESC"),
    {
      page,
      perPage,
      filters: {},
      sort: "TRENDING_DESC",
      tenraiOrderBy: "members",
    }
  );
}

export function fetchPopularAnime(page = 1, perPage = 24): Promise<AnimeListResult> {
  return fetchCombinedList(
    listCacheKey("list-popular", {}, page, "POPULARITY_DESC"),
    {
      page,
      perPage,
      filters: {},
      sort: "POPULARITY_DESC",
      tenraiOrderBy: "members",
    }
  );
}

export function fetchRecentAnime(year?: number, page = 1, perPage = 24): Promise<AnimeListResult> {
  const targetYear = typeof year === "number" ? year : new Date().getFullYear();
  return fetchCombinedList(
    listCacheKey("list-recent", { year: targetYear }, page, "START_DATE_DESC"),
    {
      page,
      perPage,
      filters: { year: targetYear },
      sort: "START_DATE_DESC",
      tenraiOrderBy: "start_date",
    }
  );
}

export function searchAnime(filters: AnimeListFilters, page = 1, perPage = 24): Promise<AnimeListResult> {
  return fetchCombinedList(
    listCacheKey("search", filters, page, "POPULARITY_DESC"),
    {
      page,
      perPage,
      filters,
      sort: "POPULARITY_DESC",
      tenraiOrderBy: "members",
    }
  );
}

/**
 * Fetch anime by season/year from semua provider metadata.
 * season: WINTER | SPRING | SUMMER | FALL
 */
export async function fetchSeasonAnime(
  year: number,
  season: "WINTER" | "SPRING" | "SUMMER" | "FALL",
  page = 1,
  perPage = 24
): Promise<AnimeListResult> {
  const cacheKey = `season:${year}:${season}:${page}:${perPage}`;
  return fetchCombinedList(cacheKey, {
    page,
    perPage,
    filters: { year, season },
    sort: "POPULARITY_DESC",
    tenraiOrderBy: "members",
  });
}

/**
 * Anime yang sedang tayang (ongoing) dari semua provider metadata, dengan pagination.
 */
export async function fetchOngoingAnime(page = 1, perPage = 24): Promise<AnimeListResult> {
  return fetchCombinedList(
    listCacheKey("list-ongoing", {}, page, "TRENDING_DESC"),
    {
      page,
      perPage,
      filters: { status: "ongoing" },
      sort: "TRENDING_DESC",
      tenraiOrderBy: "members",
    }
  );
}

export function hasActiveFilters(filters: AnimeListFilters): boolean {
  return Boolean(filters.query?.trim() || filters.genre || filters.status || filters.year);
}

function titleMatches(candidate: Anime, title: string): boolean {
  const want = normalizeTitleKey(title);
  if (!want) return false;
  return animeTitleKeys(candidate).includes(want);
}

function pickBestCandidate<T extends Anime>(
  items: T[],
  title: string,
  year?: number
): T | undefined {
  const matches = items.filter((item) => titleMatches(item, title));
  if (matches.length === 0) return undefined;
  // Hindari menggabungkan metadata remake/tahun lain dengan judul yang sama.
  if (year) {
    const sameYear = matches.find((item) => !item.year || item.year === year);
    if (sameYear) return sameYear;
  }
  return matches[0];
}

function needsEnrichment(detail: AnimeDetail): boolean {
  if (detail.provider !== "anilist") return true;
  return (
    !detail.bannerImage ||
    !detail.synopsis ||
    !detail.duration ||
    !detail.score ||
    !detail.coverImage ||
    detail.genres.length === 0 ||
    detail.studios.length === 0 ||
    !detail.episodesList ||
    detail.episodesList.length === 0 ||
    !detail.releaseSchedule ||
    detail.releaseSchedule.length === 0 ||
    detail.related.length === 0
  );
}

/**
 * Lengkapi detail dari provider lain secara paralel (best-effort).
 * Provider asal tetap memegang nilai utama; provider lain mengisi field kosong.
 */
async function enrichDetail(detail: AnimeDetail): Promise<AnimeDetail> {
  if (!needsEnrichment(detail)) return detail;
  if (!detail.title?.trim()) return detail;

  const tasks: Array<Promise<AnimeDetail | null>> = [];

  if (detail.provider !== "tenrai") {
    tasks.push(
      (async () => {
        const search = await fetchTenraiList({ search: detail.title, limit: 5, orderBy: "members" });
        const candidate = pickBestCandidate(search.items, detail.title, detail.year);
        return candidate ? fetchTenraiDetail(candidate.id) : null;
      })()
    );
  }
  if (detail.provider !== "kitsu") {
    tasks.push(
      (async () => {
        const search = await fetchKitsuList({ search: detail.title, limit: 5 });
        const candidate = pickBestCandidate(search.items, detail.title, detail.year);
        return candidate ? fetchKitsuDetail(candidate.id) : null;
      })()
    );
  }
  if (detail.provider !== "anilist") {
    tasks.push(
      (async () => {
        const search = await fetchAniListList({ search: detail.title, page: 1, perPage: 5 });
        const candidate = pickBestCandidate(search.items, detail.title, detail.year);
        return candidate ? fetchAniListDetail(candidate.id) : null;
      })()
    );
  }
  if (detail.provider !== "tmdb" && isTmdbEnabled()) {
    tasks.push(
      (async () => {
        const tmdbId = await searchTmdbAnime(detail.title);
        return tmdbId ? fetchTmdbDetail(tmdbId) : null;
      })()
    );
  }

  const settled = await Promise.allSettled(tasks);
  let merged = detail;
  for (const entry of settled) {
    if (entry.status === "fulfilled" && entry.value) {
      merged = mergeAnimeMetadata(merged, entry.value);
    }
  }
  return merged;
}

export async function fetchAnimeDetail(provider: MetadataProvider, id: number): Promise<AnimeDetail> {
  const cacheKey = `detail:v3:${provider}:${id}`;
  const cached = readCache<AnimeDetail>(cacheKey);
  if (cached && typeof cached.id === "number") return cached;

  return dedupe(cacheKey, async () => {
    const cachedAgain = readCache<AnimeDetail>(cacheKey);
    if (cachedAgain && typeof cachedAgain.id === "number") return cachedAgain;

    let detail: AnimeDetail;
    if (provider === "tenrai") {
      detail = await fetchTenraiDetail(id);
    } else if (provider === "kitsu") {
      detail = await fetchKitsuDetail(id);
    } else if (provider === "tmdb") {
      detail = await fetchTmdbDetail(id);
    } else {
      detail = await fetchAniListDetail(id);
    }
    // Gabungkan field dari provider lain (best-effort, tidak menimpa nilai utama).
    detail = await enrichDetail(detail);
    if (!detail.metadataSources?.length) {
      detail.metadataSources = [detail.provider];
    }
    writeCache(cacheKey, detail);
    return detail;
  });
}
