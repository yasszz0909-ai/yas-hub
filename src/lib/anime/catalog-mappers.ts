/**
 * Mapper murni untuk data katalog AnimeHub (AniList & Jikan) ke baris
 * anime_hub_catalog. Hanya item dengan idMal/mal_id sah yang dipertahankan.
 */

import { normalizeTitle } from "./title-match";
import { isAdultOrExplicitContent } from "./content-safety";

export type NormalizedStatus = "airing" | "completed" | "upcoming";

export interface CatalogRow {
  mal_id: number;
  title_romaji: string;
  title_english: string | null;
  title_indonesian: string | null;
  title_normalized: string;
  synopsis: string | null;
  episodes: number | null;
  status: NormalizedStatus | null;
  season: string | null;
  year: number | null;
  score: number | null;
  poster_url: string | null;
  poster_url_small: string | null;
  poster_url_large: string | null;
  genres: string[];
  studios: string[];
  source: "anilist" | "jikan";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function stripHtml(value: string | null): string | null {
  if (!value) return null;
  const text = value.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").trim();
  return text || null;
}

export function normalizeStatus(status: unknown): NormalizedStatus | null {
  const value = asString(status)?.toLowerCase();
  if (!value) return null;
  if (value.includes("not yet") || value.includes("upcoming") || value.includes("anons") || value.includes("tba")) {
    return "upcoming";
  }
  if (value.includes("airing") || value.includes("releasing") || value.includes("ongoing") || value.includes("current") || value.includes("hiatus")) {
    return "airing";
  }
  if (value.includes("finished") || value.includes("complete") || value.includes("released")) {
    return "completed";
  }
  return null;
}

export function mapAniListMediaToRow(raw: unknown): CatalogRow | null {
  if (!isRecord(raw)) return null;
  const malId = asNumber(raw.idMal);
  if (!malId || !Number.isInteger(malId) || malId <= 0) return null;

  const title = isRecord(raw.title) ? raw.title : {};
  const titleRomaji = asString(title.romaji) ?? asString(title.english) ?? "";
  if (!titleRomaji) return null;

  const cover = isRecord(raw.coverImage) ? raw.coverImage : {};
  const studiosRecord = isRecord(raw.studios) ? raw.studios : {};
  const studioNodes = Array.isArray(studiosRecord.nodes) ? studiosRecord.nodes : [];
  const genres = Array.isArray(raw.genres)
    ? raw.genres.map((item) => asString(item)).filter((item): item is string => Boolean(item))
    : [];

  if (isAdultOrExplicitContent({ title: titleRomaji, genres, isAdult: raw.isAdult === true })) {
    return null;
  }

  const averageScore = asNumber(raw.averageScore);
  const year = asNumber(raw.seasonYear) ?? (asString(raw.startDate) ? Number(asString(raw.startDate)!.slice(0, 4)) : null);
  const episodes = asNumber(raw.episodes);

  return {
    mal_id: malId,
    title_romaji: titleRomaji,
    title_english: asString(title.english),
    title_indonesian: null,
    title_normalized: normalizeTitle(titleRomaji),
    synopsis: stripHtml(asString(raw.description)),
    episodes: episodes && episodes > 0 ? Math.round(episodes) : null,
    status: normalizeStatus(raw.status),
    season: asString(raw.season)?.toLowerCase() ?? null,
    year: year && Number.isFinite(year) ? Math.round(year) : null,
    score: averageScore !== null ? Math.round((averageScore / 10) * 100) / 100 : null,
    poster_url: asString(cover.large) ?? asString(cover.medium),
    poster_url_small: asString(cover.medium),
    poster_url_large: asString(cover.large) ?? asString(cover.extraLarge),
    genres,
    studios: studioNodes
      .map((node) => (isRecord(node) ? asString(node.name) : null))
      .filter((item): item is string => Boolean(item)),
    source: "anilist",
  };
}

export function mapJikanAnimeToRow(raw: unknown): CatalogRow | null {
  if (!isRecord(raw)) return null;
  const malId = asNumber(raw.mal_id);
  if (!malId || !Number.isInteger(malId) || malId <= 0) return null;

  const titleRomaji = asString(raw.title) ?? "";
  if (!titleRomaji) return null;

  const images = isRecord(raw.images) ? raw.images : {};
  const jpg = isRecord(images.jpg) ? images.jpg : {};
  const genres = Array.isArray(raw.genres)
    ? raw.genres.map((item) => (isRecord(item) ? asString(item.name) : null)).filter((item): item is string => Boolean(item))
    : [];
  const studios = Array.isArray(raw.studios)
    ? raw.studios.map((item) => (isRecord(item) ? asString(item.name) : null)).filter((item): item is string => Boolean(item))
    : [];
  if (isAdultOrExplicitContent({ title: titleRomaji, genres, rating: asString(raw.rating) ?? undefined })) {
    return null;
  }
  const episodes = asNumber(raw.episodes);
  const score = asNumber(raw.score);
  const year = asNumber(raw.year);

  return {
    mal_id: malId,
    title_romaji: titleRomaji,
    title_english: asString(raw.title_english),
    title_indonesian: null,
    title_normalized: normalizeTitle(titleRomaji),
    synopsis: stripHtml(asString(raw.synopsis)),
    episodes: episodes && episodes > 0 ? Math.round(episodes) : null,
    status: normalizeStatus(raw.status),
    season: asString(raw.season)?.toLowerCase() ?? null,
    year: year && Number.isFinite(year) ? Math.round(year) : null,
    score: score !== null ? Math.round(score * 100) / 100 : null,
    poster_url: asString(jpg.image_url) ?? asString(jpg.large_image_url),
    poster_url_small: asString(jpg.image_url),
    poster_url_large: asString(jpg.large_image_url) ?? asString(jpg.image_url),
    genres,
    studios,
    source: "jikan",
  };
}

export function dedupeCatalogRows(rows: CatalogRow[]): CatalogRow[] {
  const byId = new Map<number, CatalogRow>();
  for (const row of rows) {
    if (!byId.has(row.mal_id)) {
      byId.set(row.mal_id, row);
    }
  }
  return [...byId.values()];
}
