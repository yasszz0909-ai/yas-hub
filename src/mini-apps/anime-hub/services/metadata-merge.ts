import type { Anime, AnimeDetail } from "../types";

/**
 * Merge metadata from a primary source (AniList) with a complement source
 * (Jikan/Kitsu/TMDB). Primary values always win; complement fills gaps.
 */
export function mergeAnimeMetadata<T extends Anime>(primary: T, complement?: Partial<Anime> | null): T {
  if (!complement) return primary;
  const merged: Anime = { ...primary };
  const keys: (keyof Anime)[] = [
    "titleEnglish",
    "titleNative",
    "coverImage",
    "bannerImage",
    "synopsis",
    "duration",
    "season",
    "trailer",
    "siteUrl",
    "format",
    "year",
    "score",
    "episodes",
  ];
  for (const key of keys) {
    if (merged[key] === undefined || merged[key] === null || merged[key] === "") {
      const val = complement[key];
      if (val !== undefined && val !== null && val !== "") {
        (merged as unknown as Record<string, unknown>)[key] = val;
      }
    }
  }
  // Arrays: fill if empty.
  if ((!merged.genres || merged.genres.length === 0) && Array.isArray(complement.genres) && complement.genres.length > 0) {
    merged.genres = complement.genres;
  }
  if ((!merged.studios || merged.studios.length === 0) && Array.isArray(complement.studios) && complement.studios.length > 0) {
    merged.studios = complement.studios;
  }
  if ((!merged.synonyms || merged.synonyms.length === 0) && Array.isArray(complement.synonyms) && complement.synonyms.length > 0) {
    merged.synonyms = complement.synonyms;
  }
  if (!merged.episodesList && complement.episodesList) merged.episodesList = complement.episodesList;
  if (!merged.releaseSchedule && complement.releaseSchedule) merged.releaseSchedule = complement.releaseSchedule;
  if (!merged.trailer && complement.trailer) merged.trailer = complement.trailer;

  // AnimeDetail-specific: studios/related.
      if ("studios" in primary && Array.isArray((primary as unknown as AnimeDetail).studios)) {
    const pStudios = (primary as unknown as AnimeDetail).studios;
    const cStudios = (complement as unknown as Partial<AnimeDetail>).studios;
    if ((!pStudios || pStudios.length === 0) && Array.isArray(cStudios) && cStudios.length > 0) {
      (merged as unknown as AnimeDetail).studios = cStudios;
    } else {
      (merged as unknown as AnimeDetail).studios = pStudios;
    }
  }
  if ("related" in primary && Array.isArray((primary as AnimeDetail).related)) {
    const pRelated = (primary as unknown as AnimeDetail).related;
    const cRelated = (complement as unknown as Partial<AnimeDetail>).related;
    if ((!pRelated || pRelated.length === 0) && Array.isArray(cRelated) && cRelated.length > 0) {
      (merged as unknown as AnimeDetail).related = cRelated;
    } else {
      (merged as unknown as AnimeDetail).related = pRelated;
    }
  }

  return merged as T;
}

/**
 * Dedup key for metadata entries: title + year + type (format).
 */
export function animeDedupKey(anime: Pick<Anime, "title" | "year" | "format">): string {
  const title = (anime.title || "").trim().toLowerCase();
  const year = anime.year ?? "";
  const format = (anime.format || "").trim().toLowerCase();
  return `${title}|${year}|${format}`;
}

/**
 * Deduplicate a list of anime by title+year+type, keeping the first (highest priority) entry.
 */
export function deduplicateAnimeList<T extends Anime>(items: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = animeDedupKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
