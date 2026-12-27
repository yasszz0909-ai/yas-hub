/**
 * Helper fetch sisi klien untuk API AnimeHub.
 */

import { fetchWithTimeout } from "@/lib/anime/client-fetch";
import type {
  AnimeCatalogItem,
  AnimeEpisode,
  LibraryResponse,
  LibraryStatus,
  PlaybackResult,
  ReviewResponse,
  ScheduleDay,
} from "./types";

interface ApiErrorBody {
  error?: string;
  message?: string;
}

async function getJson<T>(url: string, timeoutMs = 12000): Promise<T> {
  const response = await fetchWithTimeout(url, { timeoutMs, cache: "no-store" });

  if (!response.ok) {
    let message = `Permintaan gagal (${response.status})`;
    try {
      const body = (await response.json()) as ApiErrorBody;
      message = body.error || body.message || message;
    } catch {
      // Pakai pesan bawaan.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export interface CatalogQuery {
  query?: string;
  genre?: string;
  status?: string;
  sort?: string;
  source?: string;
  season?: string;
  year?: number;
  limit?: number;
  offset?: number;
}

export async function fetchCatalogPage(
  query: CatalogQuery = {}
): Promise<{ items: AnimeCatalogItem[]; total: number }> {
  const params = new URLSearchParams();

  if (query.query) params.set("q", query.query);
  if (query.genre) params.set("genre", query.genre);
  if (query.status) params.set("status", query.status);
  if (query.sort) params.set("sort", query.sort);
  if (query.source) params.set("source", query.source);
  if (query.season) params.set("season", query.season);
  if (typeof query.year === "number") params.set("year", String(query.year));
  if (typeof query.limit === "number") params.set("limit", String(query.limit));
  if (typeof query.offset === "number" && query.offset > 0) {
    params.set("offset", String(query.offset));
  }

  const suffix = params.toString();
  const json = await getJson<{ data?: AnimeCatalogItem[]; count?: number }>(
    `/api/anime/catalog${suffix ? `?${suffix}` : ""}`
  );
  const items = Array.isArray(json.data) ? json.data : [];

  return {
    items,
    total: typeof json.count === "number" ? json.count : items.length,
  };
}

export async function fetchCatalog(
  query: CatalogQuery = {}
): Promise<AnimeCatalogItem[]> {
  return (await fetchCatalogPage(query)).items;
}

export async function fetchCatalogDetail(
  malId: number
): Promise<AnimeCatalogItem | null> {
  const json = await getJson<{ data?: AnimeCatalogItem | null; watchable?: boolean }>(
    `/api/anime/catalog/${malId}`
  );
  if (!json.data) return null;
  return { ...json.data, watchable: json.watchable === true };
}

export async function fetchEpisodes(
  malId: number
): Promise<{ episodes: AnimeEpisode[]; source: string }> {
  const json = await getJson<{ data?: AnimeEpisode[]; source?: string }>(
    `/api/anime/episodes/${malId}`
  );

  return {
    episodes: Array.isArray(json.data) ? json.data : [],
    source: json.source ?? "none",
  };
}

export async function fetchSchedule(day: string): Promise<ScheduleDay[]> {
  const json = await getJson<{ data?: ScheduleDay[] }>(
    `/api/anime/schedule?day=${encodeURIComponent(day)}`
  );

  return Array.isArray(json.data) ? json.data : [];
}

export async function fetchPlayback(
  malId: number,
  episode: number
): Promise<PlaybackResult> {
  const json = await getJson<{ data?: PlaybackResult }>(
    `/api/anime/play/${malId}/${episode}`
  );
  if (!json.data) {
    throw new Error("Sumber pemutar tidak tersedia.");
  }
  return json.data;
}

export async function fetchSearchSuggestions(
  query: string,
  limit = 5
): Promise<AnimeCatalogItem[]> {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const json = await getJson<{ catalog?: AnimeCatalogItem[] }>(
    `/api/anime/search?${params.toString()}`
  );
  return Array.isArray(json.catalog) ? json.catalog : [];
}

export async function fetchRecommendations(): Promise<AnimeCatalogItem[]> {
  const json = await getJson<{ data?: AnimeCatalogItem[] }>(
    "/api/anime/recommendations"
  );
  return Array.isArray(json.data) ? json.data : [];
}

export async function fetchLibrary(): Promise<LibraryResponse> {
  const response = await fetchWithTimeout("/api/anime/library", {
    cache: "no-store",
  });

  if (response.status === 401) {
    return {
      data: [],
      authenticated: false,
      configured: true,
      schemaReady: true,
    };
  }

  if (!response.ok) {
    let message = `Gagal memuat pustaka (${response.status})`;
    try {
      const body = (await response.json()) as ApiErrorBody;
      message = body.error || body.message || message;
    } catch {
      // Pakai pesan bawaan.
    }
    throw new Error(message);
  }

  return (await response.json()) as LibraryResponse;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) {
    let message = `Permintaan gagal (${response.status})`;
    try {
      const payload = (await response.json()) as ApiErrorBody;
      message = payload.error || payload.message || message;
    } catch {
      // Pakai pesan bawaan.
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export interface LibraryPatch {
  status?: LibraryStatus;
  currentEpisode?: number;
  score?: number | null;
  isFavorite?: boolean;
}

export async function saveLibraryEntry(
  malId: number,
  patch: LibraryPatch
): Promise<void> {
  await postJson("/api/anime/library", { malId, ...patch });
}

export interface LibraryImportItem extends LibraryPatch {
  malId: number;
}

export async function importLibrary(items: LibraryImportItem[]): Promise<void> {
  await postJson("/api/anime/library", { action: "import", items });
}

export async function removeLibraryEntry(malId: number): Promise<void> {
  await postJson("/api/anime/library", { action: "remove", malId });
}

export async function fetchReviews(malId: number): Promise<ReviewResponse> {
  const json = await getJson<ReviewResponse>(`/api/anime/reviews?malId=${malId}`);
  if (!Array.isArray(json.data)) {
    return {
      data: [],
      summary: { count: 0, average: null },
      authenticated: false,
      hasReviewed: false,
      schemaReady: false,
    };
  }
  return json;
}

export async function saveReview(
  malId: number,
  input: { rating: number; body: string; isSpoiler: boolean }
): Promise<void> {
  await postJson("/api/anime/reviews", { malId, ...input });
}

export async function removeReview(malId: number): Promise<void> {
  const response = await fetchWithTimeout(`/api/anime/reviews?malId=${malId}`, {
    method: "DELETE",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Gagal menghapus ulasan.");
  }
}

export type AnimeEventType =
  | "catalog_view"
  | "search"
  | "detail_view"
  | "play"
  | "library_add"
  | "library_update"
  | "library_remove"
  | "bookmark"
  | "review_submit"
  | "recommendation_impression";

export function recordAnimeEvent(
  eventType: AnimeEventType,
  input: {
    malId?: number;
    episode?: number;
    metadata?: Record<string, string | number | boolean>;
  } = {}
): void {
  void postJson("/api/anime/events", { eventType, ...input }).catch(() => {
    // Telemetri tidak boleh mengganggu alur menonton.
  });
}
