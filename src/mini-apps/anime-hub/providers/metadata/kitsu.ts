import type { Anime, AnimeDetail, AnimeListResult, RelatedAnime } from "../../types";

/**
 * Kitsu JSON:API adapter (public, no API key required).
 * Base URL: https://kitsu.io/api/edge
 * Audited 2026-12-19: list/search/filter requests returned real HTTP 200 JSON:API payloads.
 * Kitsu is a METADATA fallback candidate only. It is never a video provider.
 */

export const KITSU_BASE_URL = "https://kitsu.io/api/edge";
const REQUEST_TIMEOUT_MS = 12000;

interface KitsuAnimeAttributes {
  slug?: string | null;
  synopsis?: string | null;
  description?: string | null;
  canonicalTitle?: string | null;
  titles?: { en?: string | null; en_jp?: string | null; ja_jp?: string | null } | null;
  abbreviatedTitles?: Array<string | null> | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: string | null;
  episodeCount?: number | null;
  episodeLength?: number | null;
  averageRating?: string | null;
  subtype?: string | null;
  posterImage?: { large?: string | null; medium?: string | null; small?: string | null } | null;
  coverImage?: { large?: string | null; medium?: string | null } | null;
}

export class KitsuRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "KitsuRequestError";
  }
}

function normalizeKitsuStatus(status?: string | null): Anime["status"] {
  switch (status?.toLowerCase()) {
    case "current":
    case "airing":
      return "ongoing";
    case "finished":
      return "completed";
    case "upcoming":
      return "upcoming";
    default:
      return "unknown";
  }
}

function positiveNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

export function mapKitsuAnime(resource: {
  id?: string | number;
  attributes?: KitsuAnimeAttributes;
}): Anime | null {
  if (!resource || resource.id === undefined) return null;
  const id = Number(resource.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  const attrs = resource.attributes ?? {};
  const title = attrs.canonicalTitle || attrs.titles?.en || attrs.titles?.en_jp || attrs.titles?.ja_jp;
  if (!title) return null;

  const year = (() => {
    const raw = attrs.startDate;
    if (!raw) return undefined;
    const parsed = Number(String(raw).slice(0, 4));
    return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
  })();

  const rawRating = attrs.averageRating ? Number(attrs.averageRating) : undefined;
  const score =
    typeof rawRating === "number" && Number.isFinite(rawRating) && rawRating > 0
      ? Math.round(rawRating * 10)
      : undefined;

  return {
    id,
    provider: "kitsu",
    title,
    titleEnglish: attrs.titles?.en || undefined,
    titleNative: attrs.titles?.ja_jp || undefined,
    synonyms: Array.isArray(attrs.abbreviatedTitles)
      ? attrs.abbreviatedTitles.filter((s): s is string => typeof s === "string" && s.trim() !== "")
      : [],
    coverImage: attrs.posterImage?.large || attrs.posterImage?.medium || undefined,
    bannerImage: attrs.coverImage?.large || attrs.coverImage?.medium || undefined,
    synopsis: attrs.synopsis?.trim() || attrs.description?.trim() || undefined,
    genres: [],
    status: normalizeKitsuStatus(attrs.status),
    statusLabel: attrs.status || undefined,
    episodes: positiveNumber(attrs.episodeCount),
    duration: positiveNumber(attrs.episodeLength),
    year,
    score,
    format: attrs.subtype || undefined,
    siteUrl: attrs.slug ? `https://kitsu.io/anime/${attrs.slug}` : undefined,
  };
}

async function kitsuGet<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${KITSU_BASE_URL}${path}`, {
      headers: { Accept: "application/vnd.api+json" },
      signal: controller.signal,
    });
    if (response.status === 429) {
      throw new KitsuRequestError("Batas permintaan Kitsu tercapai");
    }
    if (!response.ok) {
      throw new KitsuRequestError(`Kitsu HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof KitsuRequestError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new KitsuRequestError("Permintaan Kitsu habis waktu");
    }
    throw new KitsuRequestError("Gagal menghubungi Kitsu");
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchKitsuList(params: {
  search?: string;
  page?: number;
  limit?: number;
  status?: "ongoing" | "completed" | "";
  year?: number | "";
  season?: "WINTER" | "SPRING" | "SUMMER" | "FALL";
  sort?: "-userCount" | "-startDate" | "-averageRating";
}): Promise<AnimeListResult & { nextOffset?: string }> {
  const page = Math.max(1, Math.trunc(params.page ?? 1));
  const limit = Math.min(20, Math.max(1, Math.trunc(params.limit ?? 10)));
  const query = new URLSearchParams();
  query.set("page[limit]", String(limit));
  query.set("page[offset]", String((page - 1) * limit));
  if (params.search?.trim()) query.set("filter[text]", params.search.trim());
  if (params.status === "ongoing") query.set("filter[status]", "current");
  if (params.status === "completed") query.set("filter[status]", "finished");
  if (typeof params.year === "number" && Number.isFinite(params.year)) {
    query.set("filter[seasonYear]", String(params.year));
  }
  if (params.season) query.set("filter[season]", params.season.toLowerCase());
  if (params.sort) query.set("sort", params.sort);

  const payload = await kitsuGet<{
    data?: Array<{ id?: string; attributes?: KitsuAnimeAttributes }>;
    links?: { next?: string };
    meta?: { count?: number };
  }>(`/anime?${query.toString()}`);

  const items = (payload.data ?? [])
    .map(mapKitsuAnime)
    .filter((item): item is Anime => item !== null);

  return {
    items,
    page,
    hasNextPage: Boolean(payload.links?.next),
    source: "kitsu",
    nextOffset: payload.links?.next,
  };
}

export async function fetchKitsuDetail(id: number): Promise<AnimeDetail> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new KitsuRequestError("ID Kitsu tidak valid");
  }
  const payload = await kitsuGet<{
    data?: { id?: string; attributes?: KitsuAnimeAttributes };
  }>(`/anime/${id}`);
  const base = mapKitsuAnime(payload.data ?? {});
  if (!base) throw new KitsuRequestError("Anime tidak ditemukan di Kitsu");

  let related: RelatedAnime[] = [];
  try {
    const recs = await kitsuGet<{
      data?: Array<{ id?: string; attributes?: KitsuAnimeAttributes }>;
    }>(`/anime/${id}/relationships/media-relationships`);
    related = (recs.data ?? [])
      .map(mapKitsuAnime)
      .filter((item): item is Anime => item !== null)
      .slice(0, 8)
      .map((item) => ({
        id: item.id,
        provider: "kitsu" as const,
        title: item.title,
        coverImage: item.coverImage,
      }));
  } catch {
    related = [];
  }

  return { ...base, studios: [], related };
}
