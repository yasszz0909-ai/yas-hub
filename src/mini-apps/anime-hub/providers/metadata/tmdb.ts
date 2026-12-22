import type { Anime, AnimeDetail, AnimeListResult, RelatedAnime } from "../../types";

/**
 * TMDB adapter (complement for metadata). Requires TMDB_API_KEY (server-only).
 * Used to fill missing fields (poster, banner, trailer, duration, studios) on
 * top of AniList primary data. Never a video source.
 */

export const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const REQUEST_TIMEOUT_MS = 12000;

export function isTmdbEnabled(): boolean {
  return Boolean((process.env.TMDB_API_KEY || process.env.TMDB_ACCESS_TOKEN || "").trim());
}

export class TmdbRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TmdbRequestError";
  }
}

interface TmdbMedia {
  id?: number;
  name?: string | null;
  title?: string | null;
  original_name?: string | null;
  original_title?: string | null;
  overview?: string | null;
  poster_path?: string | null;
  backdrop_path?: string | null;
  first_air_date?: string | null;
  release_date?: string | null;
  vote_average?: number | null;
  genres?: Array<{ name?: string | null }>;
  episode_run_time?: Array<number> | null;
  number_of_episodes?: number | null;
  status?: string | null;
  videos?: { results?: Array<{ key?: string; site?: string; type?: string }> };
  credits?: { crew?: Array<{ job?: string; name?: string }> };
}

function toFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

function normalizeTmdbStatus(status?: string | null): Anime["status"] {
  if (!status) return "unknown";
  const s = status.toLowerCase();
  if (s.includes("returning") || s.includes("airing")) return "ongoing";
  if (s.includes("ended") || s.includes("canceled")) return "completed";
  if (s.includes("planned") || s.includes("in production")) return "upcoming";
  return "unknown";
}

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export function mapTmdbMedia(item: TmdbMedia): Anime | null {
  if (!item || typeof item.id !== "number") return null;
  const title = item.name || item.title || item.original_name || item.original_title;
  if (!title) return null;

  const year = (() => {
    const raw = item.first_air_date || item.release_date;
    if (!raw) return undefined;
    const parsed = Number(String(raw).slice(0, 4));
    return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
  })();

  const trailerKey = item.videos?.results?.find(
    (v) => v?.site === "YouTube" && (v?.type === "Trailer" || v?.type === "Teaser")
  )?.key;

  return {
    id: item.id,
    provider: "tmdb",
    title,
    titleEnglish: item.title || item.name || undefined,
    coverImage: item.poster_path ? `${TMDB_IMAGE_BASE}/w500${item.poster_path}` : undefined,
    bannerImage: item.backdrop_path ? `${TMDB_IMAGE_BASE}/w1280${item.backdrop_path}` : undefined,
    synopsis: item.overview?.trim() || undefined,
    genres: Array.isArray(item.genres)
      ? item.genres.map((g) => g?.name).filter((n): n is string => typeof n === "string" && n.trim() !== "")
      : [],
    status: normalizeTmdbStatus(item.status),
    episodes: toFiniteNumber(item.number_of_episodes),
    duration: Array.isArray(item.episode_run_time) && item.episode_run_time.length > 0
      ? item.episode_run_time[0]
      : undefined,
    year,
    score:
      typeof item.vote_average === "number" && Number.isFinite(item.vote_average)
        ? Math.round(item.vote_average * 10)
        : undefined,
    trailer: trailerKey ? `https://www.youtube.com/watch?v=${trailerKey}` : undefined,
    studios: Array.isArray(item.credits?.crew)
      ? item.credits!.crew!
          .filter((c) => c?.job === "Director" || c?.job === "Producer")
          .map((c) => c?.name)
          .filter((n): n is string => typeof n === "string" && n.trim() !== "")
      : undefined,
    synonyms: [],
  };
}

async function tmdbGet<T>(path: string): Promise<T> {
  const key = (process.env.TMDB_API_KEY || "").trim();
  const token = (process.env.TMDB_ACCESS_TOKEN || "").trim();
  if (!key && !token) {
    throw new TmdbRequestError("TMDB tidak dikonfigurasi (TMDB_API_KEY/TMDB_ACCESS_TOKEN kosong).");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const url = key
      ? `${TMDB_BASE_URL}${path}${path.includes("?") ? "&" : "?"}api_key=${encodeURIComponent(key)}`
      : `${TMDB_BASE_URL}${path}`;
    const response = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}`, Accept: "application/json" } : { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new TmdbRequestError(`TMDB HTTP ${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof TmdbRequestError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new TmdbRequestError("Permintaan TMDB habis waktu");
    }
    throw new TmdbRequestError("Gagal menghubungi TMDB");
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchTmdbAnime(title: string): Promise<number | null> {
  if (!isTmdbEnabled() || !title.trim()) return null;
  try {
    const payload = await tmdbGet<{ results?: Array<{ id?: number }> }>(
      `/search/tv?query=${encodeURIComponent(title.trim())}`
    );
    const first = payload.results?.find((r) => typeof r?.id === "number");
    return first?.id ?? null;
  } catch {
    return null;
  }
}

export async function fetchTmdbDetail(id: number): Promise<AnimeDetail> {
  if (!Number.isInteger(id) || id <= 0) throw new TmdbRequestError("ID TMDB tidak valid");
  const append = "videos,credits";
  const payload = await tmdbGet<TmdbMedia>(`/tv/${id}?append_to_response=${append}`);
  const base = mapTmdbMedia(payload);
  if (!base) throw new TmdbRequestError("Anime tidak ditemukan di TMDB");
  return { ...base, studios: base.studios ?? [], related: [] };
}

export async function fetchTmdbList(params: {
  query?: string;
  page?: number;
  limit?: number;
} = {}): Promise<AnimeListResult> {
  const page = Math.max(1, Math.trunc(params.page ?? 1));
  const limit = Math.min(20, Math.max(1, Math.trunc(params.limit ?? 12)));
  if (!isTmdbEnabled() || !params.query?.trim()) {
    return { items: [], page, hasNextPage: false, source: "tmdb" };
  }
  try {
    const payload = await tmdbGet<{
      results?: TmdbMedia[];
      total_pages?: number;
    }>(`/search/tv?query=${encodeURIComponent(params.query.trim())}&page=${page}`);
    const items = (payload.results ?? [])
      .map(mapTmdbMedia)
      .filter((item): item is Anime => item !== null)
      .slice(0, limit);
    const totalPages = typeof payload.total_pages === "number" ? payload.total_pages : page;
    return {
      items,
      page,
      hasNextPage: page < totalPages,
      source: "tmdb",
    };
  } catch {
    // TMDB bersifat pelengkap; kegagalan TMDB tidak boleh menggagalkan sumber lain.
    return { items: [], page, hasNextPage: false, source: "tmdb" };
  }
}
