/**
 * Fungsi katalog metadata AnimeHub.
 * Mengambil data dari 5 sumber publik tanpa API key dan menyimpan ke cache database.
 * Semua operasi berjalan server-side.
 */

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { ANIME_CATALOG_SOURCES, getCatalogSource } from "./sources.config";
import { normalizeTitle } from "./title-match";
import { filterSafeContent, isAdultOrExplicitContent } from "./content-safety";

export { normalizeTitle };

export const SORT_COLUMN_ALIAS: Record<string, string> = {
  name: "title_romaji",
  title: "title_romaji",
  title_romaji: "title_romaji",
  score: "score",
  year: "year",
  episodes: "episodes",
};

export interface CatalogSearchParams {
  query?: string;
  limit?: number;
  offset?: number;
  source?: string;
  genre?: string;
  status?: string;
  season?: string;
  year?: number;
  sort?: string;
}

function statusAliases(status: string): string[] {
  switch (status.trim().toLowerCase()) {
    case "airing":
      return ["Currently Airing", "RELEASING", "ongoing", "airing"];
    case "completed":
      return ["Finished Airing", "FINISHED", "released", "completed"];
    case "upcoming":
      return ["Not yet aired", "NOT_YET_RELEASED", "anons", "upcoming"];
    default:
      return [status];
  }
}

function mapAniListStatus(status?: string): string | undefined {
  switch (status?.trim().toLowerCase()) {
    case "airing":
      return "RELEASING";
    case "completed":
      return "FINISHED";
    case "upcoming":
      return "NOT_YET_RELEASED";
    default:
      return undefined;
  }
}

function mapAniListSort(sort?: string): string {
  switch (sort) {
    case "title_romaji":
      return "TITLE_ROMAJI";
    case "score":
    case "-score":
      return "SCORE_DESC";
    case "year":
    case "-year":
      return "START_DATE_DESC";
    default:
      return "POPULARITY_DESC";
  }
}

function mapJikanStatus(status?: string): string | undefined {
  switch (status?.trim().toLowerCase()) {
    case "airing":
      return "airing";
    case "completed":
      return "complete";
    case "upcoming":
      return "upcoming";
    default:
      return undefined;
  }
}

export interface CatalogItem {
  malId: number;
  titleRomaji: string;
  titleEnglish?: string;
  titleIndonesian?: string;
  titleNormalized: string;
  synopsis?: string;
  episodes?: number;
  status?: string;
  season?: string;
  year?: number;
  score?: number;
  posterUrl?: string;
  posterUrlSmall?: string;
  posterUrlLarge?: string;
  genres: string[];
  studios: string[];
  rating?: string;
  isAdult?: boolean;
  source: string;
}

/**
 * Ambil data katalog dari database cache.
 * Jika cache kosong atau source mismatch, akan diisi oleh pemanggil melalui fungsi fetchFromSource.
 */
export async function getCatalogFromCache(params: CatalogSearchParams = {}): Promise<{
  data: CatalogItem[];
  count: number;
  source: string;
  schemaReady: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { data: [], count: 0, source: "none", schemaReady: false };
  }

  const supabase = await createClient();
  let query = supabase
    .from("anime_hub_catalog")
    .select("mal_id, title_romaji, title_english, title_indonesian, title_normalized, synopsis, episodes, status, season, year, score, poster_url, poster_url_small, poster_url_large, genres, studios, source, fetched_at, updated_at", {
      count: "exact",
    })
    .order("title_romaji", { ascending: true });

  if (params.source) {
    query = query.eq("source", params.source);
  }

  if (params.genre) {
    query = query.contains("genres", [params.genre]);
  }

  if (params.status) {
    query = query.in("status", statusAliases(params.status));
  }

  if (params.season) {
    query = query.eq("season", params.season);
  }

  if (params.year) {
    query = query.eq("year", params.year);
  }

  if (params.query) {
    const q = params.query.toLowerCase().trim();
    query = query.or(`title_romaji.ilike.%${q}%,title_english.ilike.%${q}%,title_indonesian.ilike.%${q}%,title_normalized.ilike.%${q}%`);
  }

  // Sorting (alias kolom UI -> kolom DB)
  if (params.sort) {
    const rawField = params.sort.replace(/^-/, "");
    const sortField = SORT_COLUMN_ALIAS[rawField] ?? "title_romaji";
    const ascending = !params.sort.startsWith("-");
    query = query.order(sortField, { ascending });
  } else {
    query = query.order("title_romaji", { ascending: true });
  }

  if (params.limit) {
    query = query.limit(params.limit);
  }

  if (params.offset) {
    query = query.range(params.offset, params.offset + (params.limit || 20) - 1);
  }

  const { data, error } = await query;

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return { data: [], count: 0, source: "database", schemaReady: false };
    }
    return { data: [], count: 0, source: "database", schemaReady: true };
  }

  const safeData = filterSafeContent(
    (data ?? []).map((row) => ({
      malId: row.mal_id,
      titleRomaji: row.title_romaji,
      titleEnglish: row.title_english,
      titleIndonesian: row.title_indonesian,
      titleNormalized: row.title_normalized ?? "",
      synopsis: row.synopsis,
      episodes: row.episodes,
      status: row.status,
      season: row.season,
      year: row.year,
      score: row.score,
      posterUrl: row.poster_url,
      posterUrlSmall: row.poster_url_small,
      posterUrlLarge: row.poster_url_large,
      genres: row.genres ?? [],
      studios: row.studios ?? [],
      source: row.source,
    }))
  );

  return {
    data: safeData,
    // count database bisa memuat judul dewasa yang baru disaring; pakai
    // jumlah hasil aman agar UI tidak menampilkan jumlah yang menyesatkan.
    count: safeData.length,
    source: "database",
    schemaReady: true,
  };
}

/**
 * Ambil detail anime dari cache by mal_id.
 */
export async function getCatalogDetailFromCache(malId: number): Promise<{
  data: CatalogItem | null;
  schemaReady: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { data: null, schemaReady: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("anime_hub_catalog")
    .select("mal_id, title_romaji, title_english, title_indonesian, title_normalized, synopsis, episodes, status, season, year, score, poster_url, poster_url_small, poster_url_large, genres, studios, source, fetched_at, updated_at")
    .eq("mal_id", malId)
    .single();

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return { data: null, schemaReady: false };
    }
    return { data: null, schemaReady: true };
  }

  if (!data) {
    return { data: null, schemaReady: true };
  }

  const item: CatalogItem = {
    malId: data.mal_id,
    titleRomaji: data.title_romaji,
    titleEnglish: data.title_english,
    titleIndonesian: data.title_indonesian,
    titleNormalized: data.title_normalized ?? "",
    synopsis: data.synopsis,
    episodes: data.episodes,
    status: data.status,
    season: data.season,
    year: data.year,
    score: data.score,
    posterUrl: data.poster_url,
    posterUrlSmall: data.poster_url_small,
    posterUrlLarge: data.poster_url_large,
    genres: data.genres ?? [],
    studios: data.studios ?? [],
    source: data.source,
  };

  return {
    data: isAdultOrExplicitContent(item) ? null : item,
    schemaReady: true,
  };
}

/**
 * Simpan atau update data katalog ke cache database.
 */
export async function upsertCatalogToCache(items: CatalogItem[]): Promise<void> {
  const safeItems = filterSafeContent(items);
  if (!isSupabaseConfigured() || safeItems.length === 0) {
    return;
  }

  const supabase = await createClient();
  const now = new Date().toISOString();

  const rows = safeItems.map((item) => ({
    mal_id: item.malId,
    title_romaji: item.titleRomaji,
    title_english: item.titleEnglish,
    title_indonesian: item.titleIndonesian,
    title_normalized: item.titleNormalized || normalizeTitle(item.titleRomaji),
    synopsis: item.synopsis,
    episodes: item.episodes,
    status: item.status,
    season: item.season,
    year: item.year,
    score: item.score,
    poster_url: item.posterUrl,
    poster_url_small: item.posterUrlSmall,
    poster_url_large: item.posterUrlLarge,
    genres: item.genres,
    studios: item.studios,
    source: item.source,
    updated_at: now,
  }));

  const { error } = await supabase
    .from("anime_hub_catalog")
    .upsert(rows, { onConflict: "mal_id" });

  if (error && !isSupabaseSchemaMissingError(error)) {
    // Gagal menyimpan cache tidak memblokir alur utama
    console.error("Gagal menyimpan cache katalog:", error);
  }
}

const CATALOG_FETCH_TIMEOUT_MS = 5000;

async function fetchJsonWithTimeout(url: string, init: RequestInit = {}): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CATALOG_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      ...init,
    });

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    return response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

function normalizeJikanAnime(item: unknown): CatalogItem {
  const d = item as Record<string, unknown>;
  return {
    malId: Number(d["mal_id"]),
    titleRomaji: String(d["title"] ?? ""),
    titleEnglish: d["title_english"] ? String(d["title_english"]) : undefined,
    titleIndonesian: undefined,
    titleNormalized: normalizeTitle(String(d["title"] ?? "")),
    synopsis: d["synopsis"] ? String(d["synopsis"]) : undefined,
    episodes: d["episodes"] ? Number(d["episodes"]) : undefined,
    status: d["status"] ? String(d["status"]) : undefined,
    season: d["season"] ? String(d["season"]) : undefined,
    year: d["year"] ? Number(d["year"]) : undefined,
    score: d["score"] ? Number(d["score"]) : undefined,
    posterUrl: d["images"]?.["jpg"]?.["image_url"] ? String(d["images"]["jpg"]["image_url"]) : undefined,
    posterUrlSmall: undefined,
    posterUrlLarge: undefined,
    genres: Array.isArray(d["genres"])
      ? (d["genres"] as unknown[])
          .map((g) => (g as Record<string, unknown>)["name"] ? String((g as Record<string, unknown>)["name"]) : "")
          .filter(Boolean)
      : [],
    rating: d["rating"] ? String(d["rating"]) : undefined,
    studios: Array.isArray(d["studios"])
      ? (d["studios"] as unknown[])
          .map((s) => (s as Record<string, unknown>)["name"] ? String((s as Record<string, unknown>)["name"]) : "")
          .filter(Boolean)
      : [],
    source: "jikan",
  };
}

/**
 * Fetch data dari Jikan REST API.
 */
async function fetchFromJikan(params: CatalogSearchParams): Promise<CatalogItem[]> {
  const baseUrl = (getCatalogSource("jikan")?.baseUrl || "https://api.jikan.moe/v4").replace(/\/$/, "");
  const hasFilter = Boolean(params.query || params.genre || params.status);
  const url = new URL(hasFilter ? `${baseUrl}/anime` : `${baseUrl}/top/anime`);

  if (params.query) {
    url.searchParams.set("q", params.query);
  }
  if (hasFilter) {
    const status = mapJikanStatus(params.status);
    if (status) url.searchParams.set("status", status);
    if (params.genre) url.searchParams.set("genres", params.genre);
    if (params.sort) {
      if (params.sort.includes("score")) url.searchParams.set("order_by", "score");
      else if (params.sort.includes("year")) url.searchParams.set("order_by", "start_date");
      else url.searchParams.set("order_by", "title");
      url.searchParams.set("sort", params.sort.startsWith("-") ? "desc" : "asc");
    }
  }
  url.searchParams.set("limit", String(params.limit ?? 20));
  url.searchParams.set("offset", String(params.offset ?? 0));
  // Jikan menyediakan filter SFW; tetap saring ulang hasilnya secara lokal.
  url.searchParams.set("sfw", "true");

  const json = (await fetchJsonWithTimeout(url.toString(), {
    headers: { Accept: "application/json" },
  })) as { data?: unknown[] };

  return filterSafeContent((json.data ?? []).map(normalizeJikanAnime));
}

async function fetchDetailFromJikan(malId: number): Promise<CatalogItem | null> {
  const baseUrl = (getCatalogSource("jikan")?.baseUrl || "https://api.jikan.moe/v4").replace(/\/$/, "");
  const json = (await fetchJsonWithTimeout(`${baseUrl}/anime/${malId}`, {
    headers: { Accept: "application/json" },
  })) as { data?: unknown };

  if (!json.data) return null;
  const item = normalizeJikanAnime(json.data);
  return isAdultOrExplicitContent(item) ? null : item;
}

function normalizeAniListMedia(item: unknown): CatalogItem {
  const d = item as Record<string, unknown>;
  const title = d["title"] as Record<string, unknown> | undefined;
  const coverImage = d["coverImage"] as Record<string, unknown> | undefined;
  const studios = d["studios"] as Record<string, unknown> | undefined;

  return {
    malId: d["idMal"] ? Number(d["idMal"]) : 0,
    titleRomaji: title ? String(title["romaji"] ?? "") : "",
    titleEnglish: title ? (title["english"] ? String(title["english"]) : undefined) : undefined,
    titleIndonesian: undefined,
    titleNormalized: normalizeTitle(title ? String(title["romaji"] ?? "") : ""),
    synopsis: d["description"] ? String(d["description"]).replace(/<[^>]*>/g, "") : undefined,
    episodes: d["episodes"] ? Number(d["episodes"]) : undefined,
    status: d["status"] ? String(d["status"]) : undefined,
    season: d["season"] ? String(d["season"]) : undefined,
    year: d["seasonYear"] ? Number(d["seasonYear"]) : undefined,
    score: d["averageScore"] ? Number(d["averageScore"]) / 10 : undefined,
    posterUrl: coverImage ? (coverImage["large"] ? String(coverImage["large"]) : undefined) : undefined,
    posterUrlSmall: coverImage ? (coverImage["medium"] ? String(coverImage["medium"]) : undefined) : undefined,
    posterUrlLarge: coverImage ? (coverImage["large"] ? String(coverImage["large"]) : undefined) : undefined,
    genres: Array.isArray(d["genres"]) ? (d["genres"] as unknown[]).filter(Boolean).map(String) : [],
    isAdult: d["isAdult"] === true,
    studios:
      studios && Array.isArray(studios["nodes"])
        ? (studios["nodes"] as unknown[])
            .map((n) => ((n as Record<string, unknown>)["name"] ? String((n as Record<string, unknown>)["name"]) : ""))
            .filter(Boolean)
        : [],
    source: "anilist",
  };
}

/**
 * Fetch data dari AniList GraphQL API.
 */
async function fetchFromAniList(params: CatalogSearchParams): Promise<CatalogItem[]> {
  const baseUrl = getCatalogSource("anilist")?.baseUrl || "https://graphql.anilist.co";

  const query = `
    query ($search: String, $page: Int, $perPage: Int, $status: MediaStatus, $genre: String, $sort: [MediaSort]) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { total }
        media(search: $search, type: ANIME, status: $status, genre: $genre, sort: $sort, isAdult: false) {
          idMal
          title { romaji english native }
          description
          episodes
          status
          season
          seasonYear
          averageScore
          coverImage { large medium }
          genres
          isAdult
          studios { nodes { name } }
        }
      }
    }
  `;

  const variables = {
    search: params.query,
    page: Math.floor(((params.offset ?? 0) / (params.limit ?? 20)) + 1),
    perPage: params.limit ?? 20,
    status: mapAniListStatus(params.status),
    genre: params.genre || undefined,
    sort: [mapAniListSort(params.sort)],
  };

  const json = (await fetchJsonWithTimeout(baseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  })) as { data?: { Page?: { media?: unknown[] } } };

  const media = json.data?.Page?.media ?? [];
  return filterSafeContent(media.map(normalizeAniListMedia));
}

async function fetchDetailFromAniList(malId: number): Promise<CatalogItem | null> {
  const baseUrl = getCatalogSource("anilist")?.baseUrl || "https://graphql.anilist.co";

  const query = `
    query ($idMal: Int) {
      Media(idMal: $idMal, type: ANIME) {
        idMal
        title { romaji english native }
        description
        episodes
        status
        season
        seasonYear
        averageScore
        coverImage { large medium }
        genres
        isAdult
        studios { nodes { name } }
      }
    }
  `;

  const json = (await fetchJsonWithTimeout(baseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: { idMal: malId } }),
  })) as { data?: { Media?: unknown } };

  if (!json.data?.Media) return null;
  const item = normalizeAniListMedia(json.data.Media);
  if (!(item.malId > 0) || isAdultOrExplicitContent(item)) return null;
  return item;
}

async function fetchDetailFromSources(malId: number): Promise<CatalogItem | null> {
  const fetchers: Array<(id: number) => Promise<CatalogItem | null>> = [
    fetchDetailFromJikan,
    fetchDetailFromAniList,
  ];

  for (const fetcher of fetchers) {
    try {
      const item = await fetcher(malId);
      if (item && item.malId === malId) return item;
    } catch {
      // Coba sumber berikutnya.
    }
  }

  return null;
}

/**
 * Ambil detail anime: cache database dulu, lalu sumber katalog yang punya mal_id.
 */
export async function getCatalogDetail(malId: number): Promise<{
  data: CatalogItem | null;
  schemaReady: boolean;
}> {
  const cached = await getCatalogDetailFromCache(malId);
  if (cached.data) return cached;

  const item = await fetchDetailFromSources(malId);
  if (item) {
    await upsertCatalogToCache([item]);
    return { data: item, schemaReady: true };
  }

  return { data: null, schemaReady: cached.schemaReady };
}

/**
 * Fetch data dari Kitsu JSON:API.
 */
async function fetchFromKitsu(params: CatalogSearchParams): Promise<CatalogItem[]> {
  const baseUrl = getCatalogSource("kitsu")?.baseUrl || "https://kitsu.io/api/edge";
  const url = new URL(`${baseUrl}/anime`);

  if (params.query) {
    url.searchParams.set("filter[text]", params.query);
  }
  url.searchParams.set("page[limit]", String(params.limit ?? 20));
  url.searchParams.set("page[offset]", String(params.offset ?? 0));

  const response = await fetch(url.toString(), {
    cache: "no-store",
    headers: { Accept: "application/vnd.api+json", "Content-Type": "application/vnd.api+json" },
  });

  if (!response.ok) {
    throw new Error(`Kitsu error: ${response.status}`);
  }

  const json = await response.json();
  const items = (json.data ?? []).map((item: unknown) => {
    const d = item as Record<string, unknown>;
    const attributes = d["attributes"] as Record<string, unknown> | undefined;

    return {
      // ID Kitsu bukan mal_id; biarkan 0 agar item disaring dari katalog utama.
      malId: 0,
      titleRomaji: attributes ? (attributes["canonicalTitle"] ? String(attributes["canonicalTitle"]) : String(attributes["titles"]?.["en"] ?? "")) : "",
      titleEnglish: attributes ? (attributes["titles"] as Record<string, unknown> | undefined)?.["en"] ? String((attributes["titles"] as Record<string, unknown>)["en"]) : undefined : undefined,
      titleIndonesian: undefined,
      titleNormalized: normalizeTitle(attributes ? (attributes["canonicalTitle"] ? String(attributes["canonicalTitle"]) : String(attributes["titles"]?.["en"] ?? "")) : ""),
      synopsis: attributes ? (attributes["synopsis"] ? String(attributes["synopsis"]) : undefined) : undefined,
      episodes: attributes ? (attributes["episodeCount"] ? Number(attributes["episodeCount"]) : undefined) : undefined,
      status: attributes ? (attributes["status"] ? String(attributes["status"]) : undefined) : undefined,
      season: undefined,
      year: attributes ? (attributes["startDate"] ? Number(String(attributes["startDate"]).slice(0, 4)) : undefined) : undefined,
      score: attributes ? (attributes["averageRating"] ? Number(attributes["averageRating"]) / 10 : undefined) : undefined,
      posterUrl: attributes ? (attributes["posterImage"] as Record<string, unknown> | undefined)?.["large"] ? String((attributes["posterImage"] as Record<string, unknown>)["large"]) : undefined : undefined,
      posterUrlSmall: attributes ? (attributes["posterImage"] as Record<string, unknown> | undefined)?.["small"] ? String((attributes["posterImage"] as Record<string, unknown>)["small"]) : undefined : undefined,
      posterUrlLarge: attributes ? (attributes["posterImage"] as Record<string, unknown> | undefined)?.["large"] ? String((attributes["posterImage"] as Record<string, unknown>)["large"]) : undefined : undefined,
      genres: [],
      rating: attributes && attributes["ageRating"] ? String(attributes["ageRating"]) : undefined,
      studios: [],
      source: "kitsu",
    };
  });

  return items;
}

/**
 * Fetch data dari Shikimori API.
 */
async function fetchFromShikimori(params: CatalogSearchParams): Promise<CatalogItem[]> {
  const baseUrl = getCatalogSource("shikimori")?.baseUrl || "https://shikimori.one/api";
  const url = new URL(`${baseUrl}/animes`);

  if (params.query) {
    url.searchParams.set("search", params.query);
  }
  url.searchParams.set("limit", String(params.limit ?? 20));
  url.searchParams.set("offset", String(params.offset ?? 0));

  const response = await fetch(url.toString(), {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "User-Agent": "YasHub AnimeHub/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Shikimori error: ${response.status}`);
  }

  const json = await response.json();
  const items = (json ?? []).map((item: unknown) => {
    const d = item as Record<string, unknown>;
    const image = d["image"] as Record<string, unknown> | undefined;

    return {
      // ID anime Shikimori sama dengan mal_id.
      malId: d["id"] ? Number(d["id"]) : 0,
      titleRomaji: d["name"] ? String(d["name"]) : "",
      titleEnglish: d["english"] ? String(d["english"]) : undefined,
      titleIndonesian: d["russian"] ? String(d["russian"]) : undefined,
      titleNormalized: normalizeTitle(d["name"] ? String(d["name"]) : ""),
      synopsis: d["description"] ? String(d["description"]).replace(/<[^>]*>/g, "") : undefined,
      episodes: d["episodes"] ? Number(d["episodes"]) : undefined,
      status: d["status"] ? String(d["status"]) : undefined,
      season: undefined,
      year: d["aired_on"] ? Number(String(d["aired_on"]).slice(0, 4)) : undefined,
      score: d["score"] ? Number(d["score"]) / 10 : undefined,
      posterUrl: image ? (image["original"] ? String(image["original"]) : undefined) : undefined,
      posterUrlSmall: image ? (image["preview"] ? String(image["preview"]) : undefined) : undefined,
      posterUrlLarge: image ? (image["original"] ? String(image["original"]) : undefined) : undefined,
      genres: Array.isArray(d["genres"])
        ? (d["genres"] as unknown[])
            .map((genre) => ((genre as Record<string, unknown>)["name"] ? String((genre as Record<string, unknown>)["name"]) : ""))
            .filter(Boolean)
        : [],
      rating: d["rating"] ? String(d["rating"]) : undefined,
      studios: [],
      source: "shikimori",
    };
  });

  return items;
}

/**
 * Fetch data dari Anime News Network API.
 */
async function fetchFromANN(params: CatalogSearchParams): Promise<CatalogItem[]> {
  const baseUrl = getCatalogSource("ann")?.baseUrl || "https://www.animenewsnetwork.com/encyclopedia/api.php";
  const url = new URL(baseUrl);

  url.searchParams.set("anime", "1");
  if (params.query) {
    url.searchParams.set("title", params.query);
  }
  url.searchParams.set("n", String(params.limit ?? 20));

  const response = await fetch(url.toString(), {
    cache: "no-store",
    headers: { Accept: "application/xml" },
  });

  if (!response.ok) {
    throw new Error(`ANN error: ${response.status}`);
  }

  const xml = await response.text();
  // Parsing XML sederhana untuk ANN
  const items: CatalogItem[] = [];
  const animeMatches = xml.match(/<anime[^>]*id="(\d+)"[^>]*>/g) ?? [];

  for (const match of animeMatches.slice(0, params.limit ?? 20)) {
    // ANN memakai ID ensiklopedia sendiri, bukan mal_id.
    items.push({
      malId: 0,
      titleRomaji: "",
      titleEnglish: undefined,
      titleIndonesian: undefined,
      titleNormalized: "",
      synopsis: undefined,
      episodes: undefined,
      status: undefined,
      season: undefined,
      year: undefined,
      score: undefined,
      posterUrl: undefined,
      posterUrlSmall: undefined,
      posterUrlLarge: undefined,
      genres: [],
      studios: [],
      source: "ann",
    });
  }

  return items;
}

/**
 * Fetch katalog dari sumber prioritas dengan fallback berurutan.
 * Jika sumber gagal, coba sumber berikutnya.
 */
export async function fetchCatalogFromSources(params: CatalogSearchParams = {}): Promise<{
  data: CatalogItem[];
  source: string;
  schemaReady: boolean;
}> {
  // DB-first: pakai cache database bila sudah ada isinya.
  const cachedFirst = await getCatalogFromCache(params);
  if (cachedFirst.data.length > 0) {
    return {
      data: cachedFirst.data,
      source: "database",
      schemaReady: cachedFirst.schemaReady,
    };
  }

  // Katalog utama hanya memakai sumber yang ID-nya benar-benar mal_id.
  const sources = params.source
    ? ANIME_CATALOG_SOURCES.filter((s) => s.id === params.source)
    : ANIME_CATALOG_SOURCES.filter((s) => s.providesMalId);

  const fetchers: Record<string, (p: CatalogSearchParams) => Promise<CatalogItem[]>> = {
    jikan: fetchFromJikan,
    anilist: fetchFromAniList,
    kitsu: fetchFromKitsu,
    shikimori: fetchFromShikimori,
    ann: fetchFromANN,
  };

  let lastError: unknown = null;

  for (const source of sources) {
    try {
      const fetcher = fetchers[source.id];
      if (!fetcher) continue;

      const rawData = await fetcher(params);
      const data = filterSafeContent(rawData ?? []).filter(
        (item) => Number.isInteger(item.malId) && item.malId > 0
      );

      if (data.length > 0) {
        // Simpan ke cache
        await upsertCatalogToCache(data);

        return { data, source: source.id, schemaReady: true };
      }

      // Data kosong, coba sumber berikutnya
      continue;
    } catch (err) {
      lastError = err;
      continue;
    }
  }

  // Semua sumber gagal, coba ambil dari cache database
  const cacheResult = await getCatalogFromCache(params);
  if (cacheResult.data.length > 0) {
    return { data: cacheResult.data, source: "cache", schemaReady: cacheResult.schemaReady };
  }

  return { data: [], source: "none", schemaReady: true };
}
