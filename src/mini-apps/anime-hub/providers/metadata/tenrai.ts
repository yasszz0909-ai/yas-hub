import type { Anime, AnimeDetail, AnimeListResult, RelatedAnime } from "../../types";

/**
 * Tenrai REST API v4 adapter (unofficial MyAnimeList API, public, no API key).
 * Docs: https://docs.api.tenrai.moe/
 * Used as a metadata fallback only. Never used as a video source.
 */

export const TENRAI_BASE_URL = "https://api.tenrai.org/v1";
const REQUEST_TIMEOUT_MS = 12000;

interface TenraiImage {
  jpg?: { large_image_url?: string | null; image_url?: string | null };
  webp?: { large_image_url?: string | null; image_url?: string | null };
}

interface TenraiAnime {
  mal_id?: number;
  title?: string | null;
  title_english?: string | null;
  title_japanese?: string | null;
  title_synonyms?: Array<string | null> | null;
  images?: TenraiImage | null;
  synopsis?: string | null;
  genres?: Array<{ name?: string | null }> | null;
  status?: string | null;
  episodes?: number | null;
  year?: number | null;
  aired?: { prop?: { from?: { year?: number | null } } };
  score?: number | null;
  members?: number | null;
  type?: string | null;
  url?: string | null;
  duration?: string | null;
  season?: string | null;
  trailer?: { youtube_id?: string | null; url?: string | null } | null;
  studios?: Array<{ name?: string | null }> | null;
}

export class TenraiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenraiRequestError";
  }
}

function normalizeTenraiStatus(status?: string | null): Anime["status"] {
  if (!status) return "unknown";
  const s = status.toLowerCase();
  if (s.includes("currently airing")) return "ongoing";
  if (s.includes("finished airing")) return "completed";
  if (s.includes("not yet aired")) return "upcoming";
  return "unknown";
}

function toFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

export function mapTenraiAnime(item: TenraiAnime): Anime | null {
  if (!item || typeof item.mal_id !== "number") return null;
  const title = item.title || item.title_english || item.title_japanese;
  if (!title) return null;

  const cover =
    item.images?.webp?.large_image_url ||
    item.images?.jpg?.large_image_url ||
    item.images?.webp?.image_url ||
    item.images?.jpg?.image_url ||
    undefined;

  const year =
    toFiniteNumber(item.year) ?? toFiniteNumber(item.aired?.prop?.from?.year);

  return {
    id: item.mal_id,
    provider: "tenrai",
    title,
    titleEnglish: item.title_english || undefined,
    titleNative: item.title_japanese || undefined,
    synonyms: Array.isArray(item.title_synonyms)
      ? item.title_synonyms.filter((s): s is string => typeof s === "string" && s.trim() !== "")
      : [],
    coverImage: cover,
    synopsis: item.synopsis?.trim() || undefined,
    genres: Array.isArray(item.genres)
      ? item.genres.map((g) => g?.name).filter((n): n is string => typeof n === "string" && n.trim() !== "")
      : [],
    status: normalizeTenraiStatus(item.status),
    statusLabel: item.status || undefined,
    episodes: toFiniteNumber(item.episodes),
    duration: (() => {
      const m = item.duration?.match(/(\d+)\s*min/i);
      return m ? Number(m[1]) : undefined;
    })(),
    season: item.season || undefined,
    year,
    // Tenrai scores are 0-10; AnimeHub stores scores on a 0-100 scale like AniList.
    score: (() => {
      const raw = toFiniteNumber(item.score);
      return raw === undefined ? undefined : Math.round(raw * 10);
    })(),
    popularity: typeof item.members === "number" && Number.isFinite(item.members) && item.members > 0 ? item.members : undefined,
    trailer: item.trailer?.youtube_id
      ? `https://www.youtube.com/watch?v=${item.trailer.youtube_id}`
      : item.trailer?.url || undefined,
    studios: Array.isArray(item.studios)
      ? item.studios.map((s) => s?.name).filter((n): n is string => typeof n === "string" && n.trim() !== "")
      : undefined,
    format: item.type || undefined,
    siteUrl: item.url || undefined,
  };
}

async function tenraiGet<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${TENRAI_BASE_URL}${path}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (response.status === 429) {
      throw new TenraiRequestError("Batas permintaan Tenrai tercapai");
    }
    if (!response.ok) {
      throw new TenraiRequestError(`Tenrai HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof TenraiRequestError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new TenraiRequestError("Permintaan Tenrai habis waktu");
    }
    throw new TenraiRequestError("Gagal menghubungi Tenrai");
  } finally {
    clearTimeout(timeout);
  }
}

export interface TenraiListParams {
  page?: number;
  limit?: number;
  search?: string;
  genre?: string;
  status?: "ongoing" | "completed" | "";
  year?: number | "";
  season?: "WINTER" | "SPRING" | "SUMMER" | "FALL";
  orderBy?: "members" | "score" | "start_date";
}

interface TenraiGenreCache {
  at: number;
  map: Map<string, number>;
}

let tenraiGenreCache: TenraiGenreCache | null = null;

/** Nama genre AniList/UI -> ID genre MyAnimeList untuk Tenrai. */
async function resolveTenraiGenreId(name: string): Promise<number | undefined> {
  const key = name.trim().toLowerCase();
  if (!key) return undefined;
  const now = Date.now();
  if (!tenraiGenreCache || now - tenraiGenreCache.at > 24 * 60 * 60 * 1000) {
    try {
      const payload = await tenraiGet<{ data?: Array<{ mal_id?: number; name?: string | null }> }>(
        "/genres/anime"
      );
      const map = new Map<string, number>();
      for (const entry of payload.data ?? []) {
        if (typeof entry?.mal_id === "number" && entry.name) {
          map.set(entry.name.trim().toLowerCase(), entry.mal_id);
        }
      }
      tenraiGenreCache = { at: now, map };
    } catch {
      return undefined;
    }
  }
  const aliases: Record<string, string[]> = {
    "sci-fi": ["sci-fi", "science fiction"],
    "slice of life": ["slice of life"],
    psychological: ["psychological"],
    thriller: ["thriller", "suspense"],
  };
  for (const alias of [key, ...(aliases[key] ?? [])]) {
    const found = tenraiGenreCache.map.get(alias);
    if (found) return found;
  }
  return undefined;
}

const SEASON_MONTHS: Record<string, [string, string]> = {
  WINTER: ["01-01", "03-31"],
  SPRING: ["04-01", "06-30"],
  SUMMER: ["07-01", "09-30"],
  FALL: ["10-01", "12-31"],
};

/**
 * Daftar anime dari Tenrai. Mendukung pencarian, genre, status, tahun, musim,
 * dan urutan. Dipakai sebagai salah satu sumber gabungan katalog, bukan hanya fallback.
 */
export async function fetchTenraiList(params: TenraiListParams): Promise<AnimeListResult> {
  const page = Math.max(1, Math.trunc(params.page ?? 1));
  const limit = Math.min(24, Math.max(1, Math.trunc(params.limit ?? 12)));
  const search = new URLSearchParams();
  search.set("page", String(page));
  search.set("limit", String(limit));
  search.set("sfw", "true");
  if (params.orderBy) search.set("order_by", params.orderBy);
  search.set("sort", "desc");

  let genreId: number | undefined;
  if (params.genre?.trim()) {
    genreId = await resolveTenraiGenreId(params.genre);
    // Jangan kirim hasil tanpa filter genre bila ID genre tidak ditemukan.
    if (!genreId) {
      return { items: [], page, hasNextPage: false, source: "tenrai" };
    }
  }

  const year =
    typeof params.year === "number" && Number.isFinite(params.year) ? Math.trunc(params.year) : undefined;
  const season = params.season && SEASON_MONTHS[params.season] ? params.season : undefined;
  const useAnimeEndpoint = Boolean(params.search?.trim() || genreId || year || season);

  if (params.status === "ongoing") search.set("status", "airing");
  if (params.status === "completed") search.set("status", "complete");

  let path: string;
  if (useAnimeEndpoint) {
    if (params.search?.trim()) search.set("q", params.search.trim());
    if (genreId) search.set("genres", String(genreId));
    const dateYear = year ?? (season ? new Date().getFullYear() : undefined);
    if (dateYear) {
      const [startMonth, endMonth] = season ? SEASON_MONTHS[season] : ["01-01", "12-31"];
      search.set("start_date", `${dateYear}-${startMonth}`);
      search.set("end_date", `${dateYear}-${endMonth}`);
    }
    path = `/anime?${search.toString()}`;
  } else {
    path = `/top/anime?${search.toString()}`;
  }

  const payload = await tenraiGet<{
    data?: TenraiAnime[];
    pagination?: { has_next_page?: boolean };
  }>(path);

  let items = (payload.data ?? [])
    .map(mapTenraiAnime)
    .filter((item): item is Anime => item !== null);

  if (season) {
    items = items.filter(
      (item) => !item.season || item.season.trim().toUpperCase() === season
    );
  }

  return {
    items,
    page,
    hasNextPage: Boolean(payload.pagination?.has_next_page),
    source: "tenrai",
  };
}

export async function fetchTenraiDetail(id: number): Promise<AnimeDetail> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new TenraiRequestError("ID Tenrai tidak valid");
  }
  const payload = await tenraiGet<{ data?: TenraiAnime & { studios?: Array<{ name?: string | null }> } }>(
    `/anime/${id}/full`
  );
  const base = mapTenraiAnime(payload.data ?? {});
  if (!base) throw new TenraiRequestError("Anime tidak ditemukan di Tenrai");

  let related: RelatedAnime[] = [];
  try {
    const recs = await tenraiGet<{ data?: Array<{ entry?: { mal_id?: number; title?: string; images?: TenraiImage } }> }>(
      `/anime/${id}/recommendations`
    );
    related = (recs.data ?? [])
      .map((rec) => rec.entry)
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry && typeof entry.mal_id === "number"))
      .map((entry) => ({
        id: entry.mal_id as number,
        provider: "tenrai" as const,
        title: entry.title || "Tanpa judul",
        coverImage:
          entry.images?.webp?.image_url || entry.images?.jpg?.image_url || undefined,
      }))
      .slice(0, 8);
  } catch {
    related = [];
  }

  return {
    ...base,
    studios: (payload.data?.studios ?? [])
      .map((s) => s?.name)
      .filter((n): n is string => typeof n === "string" && n.trim() !== ""),
    related,
  };
}
