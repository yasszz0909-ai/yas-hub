import { createAdminClient } from "@/lib/supabase/admin";

import { CATALOG_PAGE_SIZE, MAX_CATALOG_PAGE_SIZE } from "./config";
import { assertNoError } from "./db";
import { qualityRank } from "./text";
import type {
  CatalogAnimeCard,
  CatalogAnimeDetail,
  EpisodeKind,
  PublicationStatus,
  SourceStatus,
} from "./types";

export interface CatalogQuery {
  page?: number;
  limit?: number;
  status?: "all" | "ongoing" | "completed" | "coming-soon";
  q?: string;
}

export interface CatalogPage {
  items: CatalogAnimeCard[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

interface RawCatalogRow {
  id: string;
  slug: string;
  title: string;
  synopsis: string | null;
  poster_url: string | null;
  type: string | null;
  year: number | null;
  source_status: SourceStatus;
  publication_status: PublicationStatus;
  total_episodes: number | null;
  genres: string[];
  episodes?: { count: number | string }[];
}

interface RawEpisodeRow {
  id: string;
  number: number | string;
  kind: EpisodeKind;
  title: string | null;
  aired_at: string | null;
}

interface RawPlaybackEpisode {
  id: string;
  anime_id: string;
  number: number | string;
  kind: EpisodeKind;
  title: string | null;
  verification_status: string;
  anime: {
    id: string;
    slug: string;
    title: string;
    publication_status: PublicationStatus;
    poster_url: string | null;
  } | null;
}

interface RawPlaybackStream {
  id: string;
  quality: string;
  media_type: "mp4" | "hls";
}

export interface PlaybackEpisodeResult {
  anime: {
    id: string;
    slug: string;
    title: string;
    posterUrl: string | null;
  };
  episode: {
    id: string;
    number: number;
    kind: EpisodeKind;
    title: string | null;
  };
  streams: {
    id: string;
    quality: string;
    mediaType: "mp4" | "hls";
  }[];
}

export function posterPathFor(animeId: string): string {
  return `/api/animehub/poster/${animeId}`;
}

function toCatalogCard(row: RawCatalogRow, episodeCount?: number): CatalogAnimeCard {
  const counted = row.episodes?.[0]?.count;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    synopsis: row.synopsis,
    posterUrl: row.poster_url ? posterPathFor(row.id) : null,
    type: row.type,
    year: row.year,
    sourceStatus: row.source_status,
    publicationStatus: row.publication_status,
    totalEpisodes: row.total_episodes,
    episodeCount:
      episodeCount ??
      (counted === undefined ? row.total_episodes ?? 0 : Number(counted)),
    genres: row.genres ?? [],
  };
}

export async function listAnimeCatalog(options: CatalogQuery = {}): Promise<CatalogPage> {
  const supabase = createAdminClient();
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.min(
    MAX_CATALOG_PAGE_SIZE,
    Math.max(1, Math.floor(options.limit ?? CATALOG_PAGE_SIZE))
  );
  const status = options.status ?? "all";
  const q = (options.q ?? "").trim().slice(0, 80);

  let query = supabase
    .from("anime")
    .select(
      "id, slug, title, synopsis, poster_url, type, year, source_status, publication_status, total_episodes, genres, episodes:anime_episode(count)",
      { count: "exact" }
    )
    .in("publication_status", ["PLAYABLE", "COMING_SOON"])
    .order("first_published_at", { ascending: false, nullsFirst: false })
    .order("title", { ascending: true });

  if (status === "coming-soon") {
    query = query.eq("publication_status", "COMING_SOON");
  } else if (status === "ongoing" || status === "completed") {
    query = query
      .eq("publication_status", "PLAYABLE")
      .eq("source_status", status === "ongoing" ? "ONGOING" : "COMPLETED");
  }

  if (q) query = query.ilike("title", `%${q}%`);

  const from = (page - 1) * pageSize;
  const result = await query.range(from, from + pageSize - 1);
  assertNoError(result.error, "gagal membaca katalog anime");

  const rows = (result.data ?? []) as unknown as RawCatalogRow[];
  return {
    items: rows.map((row) => toCatalogCard(row)),
    total: result.count ?? rows.length,
    page,
    pageSize,
    hasNextPage: from + rows.length < (result.count ?? rows.length),
  };
}

export async function getAnimeDetail(slug: string): Promise<CatalogAnimeDetail | null> {
  const supabase = createAdminClient();
  const animeResult = await supabase
    .from("anime")
    .select(
      "id, slug, title, alternative_title, synopsis, poster_url, type, year, source_status, publication_status, total_episodes, genres"
    )
    .eq("slug", slug)
    .in("publication_status", ["PLAYABLE", "COMING_SOON"])
    .maybeSingle();
  assertNoError(animeResult.error, "gagal membaca detail anime");

  if (!animeResult.data) return null;
  const anime = animeResult.data as RawCatalogRow & { alternative_title: string | null };

  let episodes: RawEpisodeRow[] = [];
  if (anime.publication_status === "PLAYABLE") {
    const episodeResult = await supabase
      .from("anime_episode")
      .select("id, number, kind, title, aired_at")
      .eq("anime_id", anime.id)
      .eq("verification_status", "VERIFIED")
      .order("kind", { ascending: true })
      .order("number", { ascending: true });
    assertNoError(episodeResult.error, "gagal membaca episode anime");
    episodes = (episodeResult.data ?? []) as unknown as RawEpisodeRow[];
  } else {
    // Coming soon must never expose an episode or player endpoint.
    episodes = [];
  }

  const card = toCatalogCard(anime, episodes.length);
  return {
    ...card,
    alternativeTitle: anime.alternative_title,
    episodes: episodes.map((episode) => ({
      id: episode.id,
      number: Number(episode.number),
      kind: episode.kind,
      title: episode.title,
      airedAt: episode.aired_at,
    })),
  };
}

export async function getPlaybackEpisode(episodeId: string): Promise<PlaybackEpisodeResult | null> {
  const supabase = createAdminClient();
  const episodeResult = await supabase
    .from("anime_episode")
    .select(
      "id, anime_id, number, kind, title, verification_status, anime:anime_id(id, slug, title, publication_status, poster_url)"
    )
    .eq("id", episodeId)
    .maybeSingle();
  assertNoError(episodeResult.error, "gagal membaca episode untuk pemutar");

  const episode = episodeResult.data as unknown as RawPlaybackEpisode | null;
  if (!episode || episode.verification_status !== "VERIFIED") return null;
  if (!episode.anime || episode.anime.publication_status !== "PLAYABLE") return null;

  const streamResult = await supabase
    .from("anime_stream")
    .select("id, quality, media_type")
    .eq("episode_id", episode.id)
    .eq("verification_status", "VERIFIED");
  assertNoError(streamResult.error, "gagal membaca stream episode");

  const streams = ((streamResult.data ?? []) as unknown as RawPlaybackStream[])
    .sort((a, b) => qualityRank(b.quality) - qualityRank(a.quality))
    .map((stream) => ({
      id: stream.id,
      quality: stream.quality,
      mediaType: stream.media_type,
    }));

  return {
    anime: {
      id: episode.anime.id,
      slug: episode.anime.slug,
      title: episode.anime.title,
      posterUrl: episode.anime.poster_url ? posterPathFor(episode.anime.id) : null,
    },
    episode: {
      id: episode.id,
      number: Number(episode.number),
      kind: episode.kind,
      title: episode.title,
    },
    streams,
  };
}

export async function getVisiblePoster(animeId: string): Promise<string | null> {
  const supabase = createAdminClient();
  const result = await supabase
    .from("anime")
    .select("poster_url")
    .eq("id", animeId)
    .in("publication_status", ["PLAYABLE", "COMING_SOON"])
    .maybeSingle();
  assertNoError(result.error, "gagal membaca poster anime");
  const row = result.data as { poster_url: string | null } | null;
  return row?.poster_url ?? null;
}
