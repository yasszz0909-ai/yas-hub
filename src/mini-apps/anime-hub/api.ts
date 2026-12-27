/**
 * Helper fetch sisi klien untuk API AnimeHub.
 */

import { fetchWithTimeout } from "@/lib/anime/client-fetch";
import type {
  AnimeCatalogItem,
  AnimeEpisode,
  PlaybackResult,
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
  limit?: number;
  offset?: number;
}

export async function fetchCatalog(
  query: CatalogQuery = {}
): Promise<AnimeCatalogItem[]> {
  const params = new URLSearchParams();

  if (query.query) params.set("q", query.query);
  if (query.genre) params.set("genre", query.genre);
  if (query.status) params.set("status", query.status);
  if (query.sort) params.set("sort", query.sort);
  if (query.source) params.set("source", query.source);
  if (typeof query.limit === "number") params.set("limit", String(query.limit));
  if (typeof query.offset === "number" && query.offset > 0) {
    params.set("offset", String(query.offset));
  }

  const suffix = params.toString();
  const json = await getJson<{ data?: AnimeCatalogItem[] }>(
    `/api/anime/catalog${suffix ? `?${suffix}` : ""}`
  );

  return Array.isArray(json.data) ? json.data : [];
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
