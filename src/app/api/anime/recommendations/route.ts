import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import { isAdultOrExplicitContent } from "@/lib/anime/content-safety";

export const dynamic = "force-dynamic";

const CATALOG_COLUMNS =
  "mal_id, title_romaji, title_english, title_indonesian, title_normalized, synopsis, episodes, status, season, year, score, poster_url, poster_url_small, poster_url_large, genres, studios, source, rating";

interface CatalogRow {
  mal_id: number;
  title_romaji: string;
  title_english: string | null;
  title_indonesian: string | null;
  title_normalized: string | null;
  synopsis: string | null;
  episodes: number | null;
  status: string | null;
  season: string | null;
  year: number | null;
  score: number | null;
  poster_url: string | null;
  poster_url_small: string | null;
  poster_url_large: string | null;
  genres: string[] | null;
  studios: string[] | null;
  source: string | null;
  rating: string | null;
}

interface WatchlistRow {
  mal_id: number;
  status: string | null;
  score: number | null;
  is_favorite: boolean | null;
}

function isSafe(row: CatalogRow): boolean {
  return !isAdultOrExplicitContent({
    title: row.title_romaji,
    genres: row.genres ?? [],
    rating: row.rating ?? undefined,
  });
}

function toCatalogItem(row: CatalogRow) {
  return {
    malId: row.mal_id,
    titleRomaji: row.title_romaji,
    titleEnglish: row.title_english ?? undefined,
    titleIndonesian: row.title_indonesian ?? undefined,
    titleNormalized: row.title_normalized ?? "",
    synopsis: row.synopsis ?? undefined,
    episodes: row.episodes ?? undefined,
    status: row.status ?? undefined,
    season: row.season ?? undefined,
    year: row.year ?? undefined,
    score: row.score ?? undefined,
    posterUrl: row.poster_url ?? undefined,
    posterUrlSmall: row.poster_url_small ?? undefined,
    posterUrlLarge: row.poster_url_large ?? undefined,
    genres: row.genres ?? [],
    studios: row.studios ?? [],
    source: row.source ?? "jikan",
  };
}

async function getPopular(
  supabase: Awaited<ReturnType<typeof createClient>>,
  excludeIds: number[],
  genre?: string,
  limit = 12
) {
  let query = supabase
    .from("anime_hub_catalog")
    .select(CATALOG_COLUMNS)
    .eq("is_published", true)
    .eq("playability_status", "verified")
    .eq("is_safe", true)
    .gt("playable_episode_count", 0)
    .order("score", { ascending: false, nullsFirst: false })
    .limit(limit * 3);
  if (genre) query = query.contains("genres", [genre]);
  if (excludeIds.length > 0) {
    query = query.not("mal_id", "in", `(${excludeIds.slice(0, 200).join(",")})`);
  }
  const { data, error } = await query;
  if (error) return [];
  return ((data ?? []) as CatalogRow[])
    .filter(isSafe)
    .map(toCatalogItem)
    .slice(0, limit);
}

/**
 * Rekomendasi dari genre judul yang diselesaikan, diberi favorit, atau diberi
 * skor tinggi. Bila belum ada preferensi, gunakan judul berskor tinggi.
 */
export async function GET(request: NextRequest) {
  void request;
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ data: [], authenticated: false, personalized: false });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const popular = await getPopular(supabase, [], undefined, 12);
      return NextResponse.json({
        data: popular,
        authenticated: false,
        personalized: false,
      });
    }

    const { data: watchRows } = await supabase
      .from("anime_hub_watchlist")
      .select("mal_id, status, score, is_favorite")
      .eq("user_id", user.id)
      .limit(300);

    const watched = (watchRows ?? []) as WatchlistRow[];
    const watchedIds = watched.map((row) => row.mal_id);

    if (watched.length === 0) {
      return NextResponse.json({
        data: await getPopular(supabase, [], undefined, 12),
        authenticated: true,
        personalized: false,
      });
    }

    const { data: watchedCatalog } = await supabase
      .from("anime_hub_catalog")
      .select("mal_id, genres, studios, title_romaji, rating")
      .in("mal_id", watchedIds);

    const catalogById = new Map(
      ((watchedCatalog ?? []) as Pick<CatalogRow, "mal_id" | "genres" | "rating">[]).map(
        (row) => [row.mal_id, row]
      )
    );

    const genreWeights = new Map<string, number>();
    for (const row of watched) {
      const catalog = catalogById.get(row.mal_id);
      if (!catalog || !catalog.genres) continue;
      const weight =
        (row.status === "completed" ? 3 : row.status === "watching" ? 1 : 0) +
        (row.is_favorite ? 2 : 0) +
        (row.score !== null && row.score >= 7 ? 1 : 0);
      for (const genre of catalog.genres) {
        genreWeights.set(genre, (genreWeights.get(genre) ?? 0) + Math.max(weight, 1));
      }
    }

    const topGenres = Array.from(genreWeights.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([genre]) => genre);

    const picked: ReturnType<typeof toCatalogItem>[] = [];
    const seen = new Set<number>();
    for (const genre of topGenres) {
      const items = await getPopular(supabase, watchedIds, genre, 6);
      for (const item of items) {
        if (!seen.has(item.malId)) {
          seen.add(item.malId);
          picked.push(item);
        }
      }
      if (picked.length >= 12) break;
    }

    if (picked.length < 8) {
      const fallback = await getPopular(
        supabase,
        [...watchedIds, ...Array.from(seen)],
        undefined,
        12 - picked.length
      );
      for (const item of fallback) {
        if (!seen.has(item.malId)) {
          seen.add(item.malId);
          picked.push(item);
        }
      }
    }

    return NextResponse.json({
      data: picked.slice(0, 12),
      authenticated: true,
      personalized: topGenres.length > 0,
      reasons: topGenres,
    });
  } catch {
    return NextResponse.json({ data: [], authenticated: false, personalized: false });
  }
}
