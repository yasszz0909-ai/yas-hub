import type {
  Anime,
  AnimeDetail,
  AnimeListResult,
  AnimeListSort,
  MetadataProvider,
  RelatedAnime,
} from "../../types";

/**
 * AniList GraphQL adapter (public, no API key required).
 * Docs: https://docs.anilist.co/
 */

export const ANILIST_ENDPOINT = "https://graphql.anilist.co";
const REQUEST_TIMEOUT_MS = 12000;

const MEDIA_FIELDS = `
  id
  title { romaji english native }
  synonyms
  coverImage { large medium }
  bannerImage
  description(asHtml: false)
  genres
  status
  episodes
  duration
  season
  seasonYear
  averageScore
  popularity
  format
  siteUrl
  trailer { id site thumbnail }
`;

const SEARCH_QUERY = `
  query ($page: Int, $perPage: Int, $search: String, $genre: String, $status: MediaStatus, $seasonYear: Int, $season: MediaSeason, $sort: [MediaSort]) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { hasNextPage currentPage }
      media(type: ANIME, search: $search, genre: $genre, status: $status, seasonYear: $seasonYear, season: $season, sort: $sort, isAdult: false) {
        ${MEDIA_FIELDS}
      }
    }
  }
`;

const CATALOG_QUERY = `
  query ($ids: [Int], $sort: [MediaSort]) {
    Page(page: 1, perPage: 50) {
      pageInfo { hasNextPage currentPage }
      media(type: ANIME, id_in: $ids, sort: $sort, isAdult: false) {
        ${MEDIA_FIELDS}
      }
    }
  }
`;

const DETAIL_QUERY = `
  query ($id: Int) {
    Media(id: $id, type: ANIME, isAdult: false) {
      ${MEDIA_FIELDS}
      nextAiringEpisode { episode airingAt }
      studios(isMain: true) { nodes { name } }
      airingSchedule(perPage: 50) { nodes { episode airingAt } }
      streamingEpisodes { title thumbnail url site }
      recommendations(sort: RATING_DESC, perPage: 8) {
        nodes {
          mediaRecommendation {
            id
            type
            title { romaji english }
            coverImage { large medium }
          }
        }
      }
    }
  }
`;

interface AniListMedia {
  id?: number;
  title?: { romaji?: string | null; english?: string | null; native?: string | null };
  synonyms?: Array<string | null> | null;
  coverImage?: { large?: string | null; medium?: string | null } | null;
  bannerImage?: string | null;
  description?: string | null;
  genres?: Array<string | null> | null;
  status?: string | null;
  episodes?: number | null;
  duration?: number | null;
  season?: string | null;
  seasonYear?: number | null;
  averageScore?: number | null;
  popularity?: number | null;
  format?: string | null;
  siteUrl?: string | null;
  trailer?: { id?: string | null; site?: string | null; thumbnail?: string | null } | null;
  nextAiringEpisode?: { episode?: number | null; airingAt?: number | null } | null;
}

export class MetadataRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MetadataRequestError";
  }
}

function normalizeAniListStatus(status?: string | null): Anime["status"] {
  switch (status) {
    case "RELEASING":
      return "ongoing";
    case "FINISHED":
      return "completed";
    case "NOT_YET_RELEASED":
      return "upcoming";
    default:
      return "unknown";
  }
}

const HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return HTML_ENTITIES[entity] ?? match;
  });
}

function cleanText(value?: string | null): string | undefined {
  if (!value) return undefined;
  const text = decodeEntities(
    value
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text || undefined;
}

function toFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

export function mapAniListMedia(media: AniListMedia): Anime | null {
  if (!media || typeof media.id !== "number") return null;
  const title = media.title?.romaji || media.title?.english || media.title?.native;
  if (!title) return null;

  return {
    id: media.id,
    provider: "anilist" satisfies MetadataProvider,
    title,
    titleEnglish: media.title?.english || undefined,
    titleNative: media.title?.native || undefined,
    synonyms: Array.isArray(media.synonyms)
      ? media.synonyms.filter((s): s is string => typeof s === "string" && s.trim() !== "")
      : [],
    coverImage: media.coverImage?.large || media.coverImage?.medium || undefined,
    bannerImage: media.bannerImage || undefined,
    synopsis: cleanText(media.description),
    genres: Array.isArray(media.genres)
      ? media.genres.filter((g): g is string => typeof g === "string")
      : [],
    status: normalizeAniListStatus(media.status),
    statusLabel: media.status || undefined,
    episodes: toFiniteNumber(media.episodes),
    duration: toFiniteNumber(media.duration),
    season: media.season || undefined,
    year: toFiniteNumber(media.seasonYear),
    score: toFiniteNumber(media.averageScore),
    popularity: typeof media.popularity === "number" && Number.isFinite(media.popularity) ? media.popularity : undefined,
    format: media.format || undefined,
    trailer: media.trailer?.site === "youtube" && media.trailer?.id
      ? `https://www.youtube.com/watch?v=${media.trailer.id}`
      : media.trailer?.thumbnail || undefined,
    siteUrl: media.siteUrl || undefined,
  };
}

async function anilistRequest<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(ANILIST_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new MetadataRequestError(`AniList HTTP ${response.status}`);
    }
    const payload = (await response.json()) as { data?: T; errors?: Array<{ message?: string }> };
    if (payload.errors && payload.errors.length > 0) {
      throw new MetadataRequestError(payload.errors[0]?.message || "AniList GraphQL error");
    }
    if (!payload.data) {
      throw new MetadataRequestError("AniList mengembalikan data kosong");
    }
    return payload.data;
  } catch (error) {
    if (error instanceof MetadataRequestError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new MetadataRequestError("Permintaan AniList habis waktu");
    }
    throw new MetadataRequestError("Gagal menghubungi AniList");
  } finally {
    clearTimeout(timeout);
  }
}

export type AnimeSeason = "WINTER" | "SPRING" | "SUMMER" | "FALL";

export interface AniListListParams {
  page?: number;
  perPage?: number;
  search?: string;
  genre?: string;
  status?: "ongoing" | "completed" | "";
  year?: number | "";
  season?: AnimeSeason;
  sort?: AnimeListSort;
}

export async function fetchAniListList(params: AniListListParams): Promise<AnimeListResult> {
  const page = Math.max(1, Math.trunc(params.page ?? 1));
  const perPage = Math.min(50, Math.max(1, Math.trunc(params.perPage ?? 12)));
  const variables: Record<string, unknown> = {
    page,
    perPage,
    sort: [params.sort ?? "POPULARITY_DESC"],
  };
  if (params.search?.trim()) variables.search = params.search.trim();
  if (params.genre?.trim()) variables.genre = params.genre.trim();
  if (params.status === "ongoing") variables.status = "RELEASING";
  if (params.status === "completed") variables.status = "FINISHED";
  if (typeof params.year === "number" && Number.isFinite(params.year)) variables.seasonYear = params.year;
  if (params.season) variables.season = params.season;

  const data = await anilistRequest<{
    Page?: { pageInfo?: { hasNextPage?: boolean }; media?: AniListMedia[] };
  }>(SEARCH_QUERY, variables);

  const items = (data.Page?.media ?? [])
    .map(mapAniListMedia)
    .filter((item): item is Anime => item !== null);

  return {
    items,
    page,
    hasNextPage: Boolean(data.Page?.pageInfo?.hasNextPage),
    source: "anilist",
  };
}

const AIRING_QUERY = `
  query ($ids: [Int]) {
    Page(page: 1, perPage: 50) {
      media(type: ANIME, id_in: $ids, isAdult: false) {
        id
        title { romaji english }
        coverImage { large medium }
        status
        episodes
        nextAiringEpisode { episode airingAt }
      }
    }
  }
`;

export interface AniListAiringInfo {
  id: number;
  title?: string;
  coverImage?: string;
  status?: string;
  episodes?: number;
  nextEpisode?: number;
  nextEpisodeAt?: number;
  /** Episode terbaru yang sudah tayang (0 jika belum ada). */
  latestEpisode: number;
}

export async function fetchAniListAiringInfo(ids: number[]): Promise<AniListAiringInfo[]> {
  const cleanIds = Array.from(new Set(ids.filter((id) => Number.isInteger(id) && id > 0)));
  if (cleanIds.length === 0) return [];

  const data = await anilistRequest<{
    Page?: {
      media?: Array<{
        id?: number;
        title?: { romaji?: string | null; english?: string | null };
        coverImage?: { large?: string | null; medium?: string | null };
        status?: string | null;
        episodes?: number | null;
        nextAiringEpisode?: { episode?: number | null; airingAt?: number | null } | null;
      }>;
    };
  }>(AIRING_QUERY, { ids: cleanIds });

  return (data.Page?.media ?? [])
    .filter((media): media is NonNullable<typeof media> & { id: number } => typeof media?.id === "number")
    .map((media) => {
      const nextEpisode = toFiniteNumber(media.nextAiringEpisode?.episode);
      const nextEpisodeAt = toFiniteNumber(media.nextAiringEpisode?.airingAt);
      const totalEpisodes = toFiniteNumber(media.episodes);
      let latestEpisode = 0;
      if (nextEpisode && nextEpisode > 1) {
        latestEpisode = nextEpisode - 1;
      } else if (media.status === "FINISHED" && totalEpisodes) {
        latestEpisode = totalEpisodes;
      } else if (!nextEpisode && totalEpisodes && media.status !== "NOT_YET_RELEASED") {
        latestEpisode = totalEpisodes;
      }
      return {
        id: media.id,
        title: media.title?.romaji || media.title?.english || undefined,
        coverImage: media.coverImage?.large || media.coverImage?.medium || undefined,
        status: media.status || undefined,
        episodes: totalEpisodes,
        nextEpisode,
        nextEpisodeAt,
        latestEpisode,
      };
    });
}

export async function fetchAniListCatalog(
  ids: number[],
  sort: AnimeListSort = "TRENDING_DESC"
): Promise<AnimeListResult> {
  const cleanIds = Array.from(new Set(ids.filter((id) => Number.isInteger(id) && id > 0)));
  if (cleanIds.length === 0) {
    return { items: [], page: 1, hasNextPage: false, source: "anilist" };
  }

  const data = await anilistRequest<{
    Page?: { pageInfo?: { hasNextPage?: boolean }; media?: AniListMedia[] };
  }>(CATALOG_QUERY, { ids: cleanIds, sort: [sort] });

  const items = (data.Page?.media ?? [])
    .map(mapAniListMedia)
    .filter((item): item is Anime => item !== null);

  return {
    items,
    page: 1,
    hasNextPage: Boolean(data.Page?.pageInfo?.hasNextPage),
    source: "anilist",
  };
}

export async function fetchAniListDetail(id: number): Promise<AnimeDetail> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new MetadataRequestError("ID AniList tidak valid");
  }
  const data = await anilistRequest<{
    Media?: AniListMedia & {
      studios?: { nodes?: Array<{ name?: string | null }> };
      airingSchedule?: { nodes?: Array<{ episode?: number | null; airingAt?: number | null }> };
      streamingEpisodes?: Array<{ title?: string | null; thumbnail?: string | null; url?: string | null; site?: string | null }>;
      recommendations?: {
        nodes?: Array<{
          mediaRecommendation?: {
            id?: number;
            type?: string;
            title?: { romaji?: string | null; english?: string | null };
            coverImage?: { large?: string | null; medium?: string | null };
          } | null;
        }>;
      };
    };
  }>(DETAIL_QUERY, { id });

  const base = mapAniListMedia(data.Media ?? {});
  if (!base) throw new MetadataRequestError("Anime tidak ditemukan di AniList");

  const related: RelatedAnime[] = (data.Media?.recommendations?.nodes ?? [])
    .map((node) => node?.mediaRecommendation)
    .filter((rec): rec is NonNullable<typeof rec> => Boolean(rec && rec.type === "ANIME" && typeof rec.id === "number"))
    .map((rec) => ({
      id: rec.id as number,
      provider: "anilist" as const,
      title: rec.title?.romaji || rec.title?.english || "Tanpa judul",
      coverImage: rec.coverImage?.large || rec.coverImage?.medium || undefined,
    }))
    .slice(0, 8);

  const studios = (data.Media?.studios?.nodes ?? [])
    .map((s) => s?.name)
    .filter((n): n is string => typeof n === "string" && n.trim() !== "");

  const airingNodes = data.Media?.airingSchedule?.nodes ?? [];
  const streamingEps = data.Media?.streamingEpisodes ?? [];

  const nowSeconds = Math.floor(Date.now() / 1000);
  const airedCount = airingNodes.filter(
    (node) => typeof node?.episode === "number" && typeof node?.airingAt === "number" && (node.airingAt as number) <= nowSeconds
  ).length;
  const nextEpisode = toFiniteNumber(data.Media?.nextAiringEpisode?.episode);
  if (base.status === "ongoing") {
    // Utamakan episode berikutnya dari AniList; airingSchedule dibatasi 50 node
    // sehingga tidak cukup untuk seri panjang seperti One Piece.
    const latestEpisode = nextEpisode && nextEpisode > 1 ? nextEpisode - 1 : airedCount;
    if (latestEpisode > 0 && (!base.episodes || latestEpisode < base.episodes)) {
      base.episodes = latestEpisode;
    }
  }
  const episodesList = airingNodes.length > 0
    ? airingNodes
        .filter((n) => typeof n?.episode === "number")
        .map((n) => {
          const epIndex = (n.episode as number) - 1;
          const title = streamingEps[epIndex]?.title?.trim();
          return {
            number: n.episode as number,
            title: title || undefined,
            releaseDate: n.airingAt ? new Date(n.airingAt * 1000).toISOString() : undefined,
            duration: toFiniteNumber(data.Media?.duration),
          };
        })
    : streamingEps.map((ep, idx) => ({
        number: idx + 1,
        title: (typeof ep?.title === "string" ? ep.title.trim() : undefined) || undefined,
        duration: toFiniteNumber(data.Media?.duration),
      }));

  const releaseSchedule = (data.Media?.airingSchedule?.nodes ?? [])
    .filter((n) => typeof n?.episode === "number")
    .map((n) => ({
      day: new Date((n.airingAt ?? 0) * 1000).toLocaleDateString("en-US", { weekday: "long" }),
      hour: new Date((n.airingAt ?? 0) * 1000).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }),
      timezone: "UTC",
    }));

  return {
    ...base,
    studios,
    episodesList: episodesList.length > 0 ? episodesList : undefined,
    releaseSchedule: releaseSchedule.length > 0 ? releaseSchedule : undefined,
    related,
  };
}
