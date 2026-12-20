import { NextRequest, NextResponse } from "next/server";
import {
  fetchCatalogAnime,
  fetchTrendingAnime,
  fetchPopularAnime,
  fetchOngoingAnime,
  fetchRecentAnime,
  searchAnime,
  fetchSeasonAnime,
  isAnimePlayable,
  type AnimeListSort,
} from "@/mini-apps/anime-hub/services/metadata-service";
import { getSourceTitleIndex, matchSourceTitle } from "@/lib/anime-stream/catalog-index";
import type { AnimeListFilters } from "@/mini-apps/anime-hub/types";

const LIST_KINDS: Record<string, AnimeListSort> = {
  trending: "TRENDING_DESC",
  popular: "POPULARITY_DESC",
  recent: "START_DATE_DESC",
};

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind") ?? "trending";
    const page = Math.max(1, Math.trunc(Number(searchParams.get("page") ?? "1")));
    const perPage = Math.min(100, Math.max(1, Math.trunc(Number(searchParams.get("perPage") ?? "24"))));
    const sort = searchParams.get("sort") as AnimeListSort ?? "TRENDING_DESC";
    const season = searchParams.get("season") as
      | "WINTER"
      | "SPRING"
      | "SUMMER"
      | "FALL"
      | undefined;
    const yearRaw = searchParams.get("year");
    const year = yearRaw ? Math.trunc(Number(yearRaw)) : undefined;
    const query = searchParams.get("query") ?? undefined;
    const genre = searchParams.get("genre") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    const filters: AnimeListFilters = {};
    if (query) filters.query = query;
    if (genre) filters.genre = genre;
    if (status === "ongoing" || status === "completed") filters.status = status;
    if (year) filters.year = year;
    if (season) filters.season = season;

    let result;
    switch (kind) {
      case "trending":
      case "popular":
      case "recent":
      case "ongoing":
      case "completed":
        if (kind === "completed") {
          result = await fetchCatalogAnime("POPULARITY_DESC", page, perPage, { ...filters, status: "completed" });
        } else if (kind === "ongoing") {
          result = await fetchOngoingAnime(page, perPage);
        } else if (season || year || query || genre) {
          result = await fetchCatalogAnime(sort, page, perPage, filters);
        } else {
          const listFn =
            kind === "popular"
              ? fetchPopularAnime
              : kind === "recent"
                ? fetchRecentAnime
                : fetchTrendingAnime;
          result = await listFn(page, perPage);
        }
        break;
      case "season":
        if (!year || !season) {
          return NextResponse.json(
            { error: "Parameter year dan season wajib diisi untuk kind=season" },
            { status: 400 }
          );
        }
        result = await fetchSeasonAnime(year, season, page, perPage);
        break;
      case "search":
        result = await searchAnime(filters, page, perPage);
        break;
      default:
        result = await fetchCatalogAnime(sort, page, perPage, filters);
        break;
    }

    // Tambahkan flag playable ke setiap item untuk konsumsi klien:
    // sumber statis terverifikasi ATAU judul cocok dengan indeks sumber aktif.
    const index = await getSourceTitleIndex();
    const itemsWithPlayable = await Promise.all(
      result.items.map(async (item) => ({
        ...item,
        playable:
          item.status !== "upcoming" &&
          (isAnimePlayable(item.provider, item.id) ||
            Boolean(matchSourceTitle([item.title, item.titleEnglish, ...item.synonyms], index))),
      }))
    );

    return NextResponse.json({
      items: itemsWithPlayable,
      page: result.page,
      hasNextPage: result.hasNextPage,
      source: result.source,
      kind,
      filters,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat katalog anime" },
      { status: 500 }
    );
  }
}