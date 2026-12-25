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
import type { AnimeListFilters } from "@/mini-apps/anime-hub/types";
import { seasonTitleVariants } from "@/lib/anime-stream/title-normalizer";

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
      case "search": {
        result = await searchAnime(filters, page, perPage);
        // AniList tidak menemukan apa pun untuk kueri berpenanda musim seperti
        // "Demon Slayer Season 3". Coba ulang dengan judul dasar agar hasil
        // tidak kosong; pengguna tetap bisa memilih judul yang benar.
        const rawQuery = filters.query?.trim() ?? "";
        if (result.items.length === 0 && rawQuery) {
          const baseQuery = seasonTitleVariants(rawQuery).find((variant) =>
            !/\b(?:season|cour|part)\s*\d+\b/i.test(variant)
          );
          if (baseQuery && baseQuery !== rawQuery) {
            result = await searchAnime({ ...filters, query: baseQuery }, page, perPage);
          }
        }
        break;
      }
      default:
        result = await fetchCatalogAnime(sort, page, perPage, filters);
        break;
    }

    // Tambahkan flag playable dan status streaming ke setiap item untuk konsumsi klien:
    // "available" hanya untuk stream yang sudah diverifikasi mengembalikan sumber.
    const itemsWithPlayable = await Promise.all(
      result.items.map(async (item) => {
        let streamingStatus: "available" | "unavailable" = "unavailable";
        if (item.status !== "upcoming" && isAnimePlayable(item.provider, item.id)) {
          streamingStatus = "available";
        }
        return {
          ...item,
          playable: streamingStatus === "available",
          streamingStatus,
        };
      })
    );

    return NextResponse.json({
      items: itemsWithPlayable,
      page: result.page,
      hasNextPage: result.hasNextPage,
      source: result.source,
      sources: result.sources,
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