/**
 * Seed katalog AnimeHub (target 5.000 judul) dan resolver mapping streaming.
 * Semua penulisan lewat getAnimeDbWriter(); setiap panggilan dibatasi jumlah
 * halaman/judul agar aman untuk batas waktu serverless dan bisa dilanjutkan.
 */

import { getCatalogSource } from "./sources.config";
import { getAnimeDbWriter } from "./db-writer";
import {
  dedupeCatalogRows,
  mapAniListMediaToRow,
  mapJikanAnimeToRow,
  type CatalogRow,
} from "./catalog-mappers";
import { NEGATIVE_CACHE_TTL_MS, resolveAnimeStream } from "./failover";
import type { SupabaseClient } from "@supabase/supabase-js";

// Seed metadata tidak lagi menjadi target publikasi. Publikasi hanya berasal
// dari anime_source_inventory yang epokenya sudah terverifikasi.
export const CATALOG_SEED_TARGET = 0;
export const ANILIST_SEED_PAGE_SIZE = 50;
export const JIKAN_SEED_PAGE_SIZE = 25;
export const CATALOG_UPSERT_CHUNK = 500;
export const MAX_SEED_PAGES_PER_CALL = 10;
export const MAX_RESOLVE_PER_CALL = 12;
export const RESOLVER_BATCH_SIZE = 6;
export const RESOLVER_PARALLEL = 3;
export const SEED_FETCH_TIMEOUT_MS = 12000;

export type SeedProvider = "anilist" | "jikan";

interface AniListPageResponse {
  data?: {
    Page?: {
      pageInfo?: { total?: number; currentPage?: number; hasNextPage?: boolean };
      media?: unknown[];
    };
  };
  errors?: Array<{ message?: string }>;
}

interface JikanPageResponse {
  data?: unknown[];
  pagination?: { has_next_page?: boolean; current_page?: number };
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJsonWithRetry<T>(
  url: string,
  init: RequestInit,
  attempts = 3
): Promise<T> {
  let lastError: Error = new Error("Permintaan gagal");
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SEED_FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        ...init,
        cache: "no-store",
        signal: controller.signal,
      });
      if (isRetryableStatus(response.status)) {
        lastError = new Error(`HTTP ${response.status}`);
        await sleep(600 * (attempt + 1));
        continue;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return (await response.json()) as T;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Permintaan gagal");
      if (attempt < attempts - 1) {
        await sleep(600 * (attempt + 1));
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

const ANILIST_QUERY = `
  query ($page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { total currentPage hasNextPage }
      media(type: ANIME, sort: [POPULARITY_DESC], isAdult: false) {
        idMal
        title { romaji english native }
        description
        episodes
        status
        season
        seasonYear
        startDate { year }
        averageScore
        coverImage { large medium extraLarge }
        genres
        isAdult
        studios { nodes { name } }
      }
    }
  }
`;

async function fetchAniListSeedPage(page: number, perPage: number): Promise<{
  rows: CatalogRow[];
  hasNextPage: boolean;
}> {
  const baseUrl = getCatalogSource("anilist")?.baseUrl || "https://graphql.anilist.co";
  const json = await fetchJsonWithRetry<AniListPageResponse>(
    baseUrl,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: ANILIST_QUERY, variables: { page, perPage } }),
    }
  );
  if (json.errors && json.errors.length > 0) {
    throw new Error(json.errors[0]?.message || "AniList GraphQL error");
  }
  const pageInfo = json.data?.Page?.pageInfo;
  const media = json.data?.Page?.media ?? [];
  const rows = media
    .map(mapAniListMediaToRow)
    .filter((row): row is CatalogRow => row !== null);
  return {
    rows: dedupeCatalogRows(rows),
    hasNextPage: Boolean(pageInfo?.hasNextPage),
  };
}

async function fetchJikanSeedPage(page: number, perPage: number): Promise<{
  rows: CatalogRow[];
  hasNextPage: boolean;
}> {
  const baseUrl = (getCatalogSource("jikan")?.baseUrl || "https://api.jikan.moe/v4").replace(/\/+$/, "");
  const url = `${baseUrl}/top/anime?page=${page}&limit=${perPage}&sfw=true`;
  const json = await fetchJsonWithRetry<JikanPageResponse>(url, {
    headers: { Accept: "application/json" },
  });
  const rows = (json.data ?? [])
    .map(mapJikanAnimeToRow)
    .filter((row): row is CatalogRow => row !== null);
  return {
    rows: dedupeCatalogRows(rows),
    hasNextPage: Boolean(json.pagination?.has_next_page),
  };
}

async function upsertCatalogRows(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  rows: CatalogRow[]
): Promise<number> {
  let upserted = 0;
  const now = new Date().toISOString();
  for (let i = 0; i < rows.length; i += CATALOG_UPSERT_CHUNK) {
    const chunk = rows.slice(i, i + CATALOG_UPSERT_CHUNK).map((row) => ({
      ...row,
      updated_at: now,
    }));
    const { error } = await writer
      .from("anime_hub_catalog")
      .upsert(chunk, { onConflict: "mal_id" });
    if (error) {
      throw new Error(`Gagal upsert katalog: ${error.message}`);
    }
    upserted += chunk.length;
  }
  return upserted;
}

async function countTable(
  client: SupabaseClient,
  table: string,
  filters: Record<string, string | number | boolean> = {}
): Promise<number | null> {
  let query = client.from(table).select("*", { count: "exact", head: true });
  for (const [column, value] of Object.entries(filters)) {
    query = query.eq(column, value);
  }
  const { count, error } = await query;
  if (error) return null;
  return count ?? 0;
}

export interface SeedStepInput {
  provider?: SeedProvider;
  page?: number;
  maxPages?: number;
}

export interface SeedStepResult {
  ok: boolean;
  error?: string;
  provider: SeedProvider;
  startPage: number;
  pagesProcessed: number;
  processed: number;
  upserted: number;
  nextPage: number;
  exhausted: boolean;
  catalogTotal: number | null;
}

/**
 * Jalankan seed katalog per batch halaman. Idempoten (upsert mal_id) dan
 * melanjutkan dari nomor halaman yang diberikan.
 */
export async function seedCatalogStep(input: SeedStepInput = {}): Promise<SeedStepResult> {
  const provider: SeedProvider = input.provider === "jikan" ? "jikan" : "anilist";
  const startPage = Math.max(1, Math.trunc(input.page ?? 1));
  const maxPages = Math.max(1, Math.min(input.maxPages ?? MAX_SEED_PAGES_PER_CALL, MAX_SEED_PAGES_PER_CALL));
  const pageSize = provider === "jikan" ? JIKAN_SEED_PAGE_SIZE : ANILIST_SEED_PAGE_SIZE;

  const base: SeedStepResult = {
    ok: false,
    provider,
    startPage,
    pagesProcessed: 0,
    processed: 0,
    upserted: 0,
    nextPage: startPage,
    exhausted: false,
    catalogTotal: null,
  };

  const writer = getAnimeDbWriter();
  if (!writer) {
    return { ...base, error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi" };
  }

  let page = startPage;
  let processed = 0;
  let upserted = 0;
  let pagesProcessed = 0;
  let exhausted = false;

  try {
    for (let i = 0; i < maxPages; i += 1) {
      const result =
        provider === "jikan"
          ? await fetchJikanSeedPage(page, pageSize)
          : await fetchAniListSeedPage(page, pageSize);

      pagesProcessed += 1;
      processed += result.rows.length;
      upserted += await upsertCatalogRows(writer, result.rows);

      page += 1;
      if (!result.hasNextPage || result.rows.length === 0) {
        exhausted = true;
        break;
      }
      if (provider === "jikan") {
        await sleep(400);
      }
    }
  } catch (error) {
    return {
      ...base,
      error: error instanceof Error ? error.message : "Seed gagal",
      pagesProcessed,
      processed,
      upserted,
      nextPage: page,
      exhausted: false,
      catalogTotal: await countTable(writer, "anime_hub_catalog"),
    };
  }

  return {
    ok: true,
    provider,
    startPage,
    pagesProcessed,
    processed,
    upserted,
    nextPage: exhausted ? 1 : page,
    exhausted,
    catalogTotal: await countTable(writer, "anime_hub_catalog"),
  };
}

export interface AnimeSeedStats {
  schemaReady: boolean;
  catalogTarget: number;
  catalogTotal: number;
  youtubeMappingTotal: number;
  streamingResolved: number;
  streamingUnavailable: number;
  streamingAmbiguous: number;
  perSource: Record<string, { resolved: number; unavailable: number; ambiguous: number }>;
}

/**
 * Statistik nyata katalog, mapping YouTube, dan mapping sumber cadangan.
 */
export async function getAnimeSeedStats(): Promise<AnimeSeedStats> {
  const empty: AnimeSeedStats = {
    schemaReady: false,
    catalogTarget: CATALOG_SEED_TARGET,
    catalogTotal: 0,
    youtubeMappingTotal: 0,
    streamingResolved: 0,
    streamingUnavailable: 0,
    streamingAmbiguous: 0,
    perSource: {},
  };

  const writer = getAnimeDbWriter();
  if (!writer) return empty;

  const catalogTotal = await countTable(writer, "anime_hub_catalog");
  if (catalogTotal === null) return empty;

  const youtubeMappingTotal = (await countTable(writer, "anime_youtube_mapping")) ?? 0;

  const statuses: Array<"resolved" | "unavailable" | "ambiguous"> = [
    "resolved",
    "unavailable",
    "ambiguous",
  ];
  const counts: Record<string, number> = {};
  for (const status of statuses) {
    counts[status] =
      (await countTable(writer, "anime_streaming_source_mapping", { status })) ?? 0;
  }

  const perSource: Record<string, { resolved: number; unavailable: number; ambiguous: number }> = {};
  for (const sourceId of ["sankavollereii", "sansekai", "akuari", "anitop", "consumet"]) {
    perSource[sourceId] = { resolved: 0, unavailable: 0, ambiguous: 0 };
    for (const status of statuses) {
      const count =
        (await countTable(writer, "anime_streaming_source_mapping", {
          source_id: sourceId,
          status,
        })) ?? 0;
      perSource[sourceId][status] = count;
    }
  }

  return {
    schemaReady: true,
    catalogTarget: CATALOG_SEED_TARGET,
    catalogTotal,
    youtubeMappingTotal,
    streamingResolved: counts.resolved ?? 0,
    streamingUnavailable: counts.unavailable ?? 0,
    streamingAmbiguous: counts.ambiguous ?? 0,
    perSource,
  };
}

export interface ResolveStepInput {
  limit?: number;
  cursorMalId?: number;
}

export interface ResolveStepResult {
  ok: boolean;
  error?: string;
  processed: number;
  resolved: number;
  unavailable: number;
  ambiguous: number;
  nextCursor: number;
  hasMore: boolean;
}

/**
 * Resolver mapping streaming: ambil batch judul katalog (kursor mal_id),
 * resolusi lewat failover DB-first, simpan hasilnya.
 */
export async function resolveMappingStep(
  input: ResolveStepInput = {}
): Promise<ResolveStepResult> {
  const limit = Math.max(1, Math.min(input.limit ?? RESOLVER_BATCH_SIZE, MAX_RESOLVE_PER_CALL));
  const cursor = Math.max(0, Math.trunc(input.cursorMalId ?? 0));
  const base: ResolveStepResult = {
    ok: false,
    processed: 0,
    resolved: 0,
    unavailable: 0,
    ambiguous: 0,
    nextCursor: cursor,
    hasMore: false,
  };

  const writer = getAnimeDbWriter();
  if (!writer) {
    return { ...base, error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi" };
  }

  const { data, error } = await writer
    .from("anime_hub_catalog")
    .select("mal_id, title_romaji, title_english")
    .gt("mal_id", cursor)
    .order("mal_id", { ascending: true })
    .limit(limit);

  if (error) {
    return { ...base, error: `Gagal membaca katalog: ${error.message}` };
  }

  const rows = (data ?? []) as Array<{ mal_id: number; title_romaji: string; title_english: string | null }>;
  let resolved = 0;
  let unavailable = 0;
  let ambiguous = 0;
  let nextCursor = cursor;

  for (let i = 0; i < rows.length; i += RESOLVER_PARALLEL) {
    const batch = rows.slice(i, i + RESOLVER_PARALLEL);
    const results = await Promise.all(
      batch.map(async (row) => {
        const title = row.title_romaji || row.title_english || "";
        const result = await resolveAnimeStream({ malId: row.mal_id, title });
        return { malId: row.mal_id, status: result.status };
      })
    );
    for (const result of results) {
      if (result.status === "resolved") resolved += 1;
      else if (result.status === "ambiguous") ambiguous += 1;
      else unavailable += 1;
      nextCursor = Math.max(nextCursor, result.malId);
    }
  }

  return {
    ok: true,
    processed: rows.length,
    resolved,
    unavailable,
    ambiguous,
    nextCursor,
    hasMore: rows.length === limit,
  };
}

/**
 * Refresh judul yang sedang tayang (AniList status RELEASING) ke katalog.
 */
export async function refreshAiringCatalogStep(): Promise<{
  ok: boolean;
  processed: number;
  error?: string;
}> {
  const writer = getAnimeDbWriter();
  if (!writer) return { ok: false, processed: 0, error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi" };

  const AIRING_QUERY = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, status: RELEASING, sort: [POPULARITY_DESC], isAdult: false) {
          idMal
          title { romaji english native }
          description
          episodes
          status
          season
          seasonYear
          startDate { year }
          averageScore
          coverImage { large medium extraLarge }
          genres
          isAdult
          studios { nodes { name } }
        }
      }
    }
  `;

  try {
    const baseUrl = getCatalogSource("anilist")?.baseUrl || "https://graphql.anilist.co";
    const json = await fetchJsonWithRetry<AniListPageResponse>(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: AIRING_QUERY, variables: { page: 1, perPage: 50 } }),
    });
    const rows = dedupeCatalogRows(
      (json.data?.Page?.media ?? [])
        .map(mapAniListMediaToRow)
        .filter((row): row is CatalogRow => row !== null)
    );
    const processed = await upsertCatalogRows(writer, rows);
    return { ok: true, processed };
  } catch (error) {
    return {
      ok: false,
      processed: 0,
      error: error instanceof Error ? error.message : "Refresh gagal",
    };
  }
}

/**
 * Hapus baris negative cache (unavailable/ambiguous) yang sudah lewat TTL 7 hari.
 */
export async function cleanupExpiredNegativeCache(): Promise<{ ok: boolean; deleted: number }> {
  const writer = getAnimeDbWriter();
  if (!writer) return { ok: false, deleted: 0 };
  const cutoff = new Date(Date.now() - NEGATIVE_CACHE_TTL_MS).toISOString();
  const { data, error } = await writer
    .from("anime_streaming_source_mapping")
    .delete()
    .in("status", ["unavailable", "ambiguous"])
    .lt("checked_at", cutoff)
    .select("id");
  if (error) return { ok: false, deleted: 0 };
  return { ok: true, deleted: Array.isArray(data) ? data.length : 0 };
}

export { resolveAnimeStream };
