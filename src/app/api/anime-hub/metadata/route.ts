import { NextRequest, NextResponse } from "next/server";
import { fetchAnimeDetail, searchAnime, fetchCatalogAnime } from "@/mini-apps/anime-hub/services/metadata-service";
import type { MetadataProvider, AnimeListFilters } from "@/mini-apps/anime-hub/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action") ?? "detail";
    const provider = (searchParams.get("provider") ?? "anilist") as MetadataProvider;
    const idRaw = searchParams.get("id");
    const id = idRaw ? Math.trunc(Number(idRaw)) : undefined;

    if (action === "detail") {
      if (!id || id <= 0) {
        return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
      }
      const detail = await fetchAnimeDetail(provider, id);
      return NextResponse.json({ detail });
    }

    if (action === "search") {
      const page = Math.max(1, Math.trunc(Number(searchParams.get("page") ?? "1")));
      const perPage = Math.min(100, Math.max(1, Math.trunc(Number(searchParams.get("perPage") ?? "24"))));
      const filters: AnimeListFilters = {};
      const query = searchParams.get("query");
      const genre = searchParams.get("genre");
      const status = searchParams.get("status");
      const yearRaw = searchParams.get("year");
      const year = yearRaw ? Math.trunc(Number(yearRaw)) : undefined;
      const season = searchParams.get("season") as
        | "WINTER"
        | "SPRING"
        | "SUMMER"
        | "FALL"
        | undefined;

      if (query) filters.query = query;
      if (genre) filters.genre = genre;
      if (status === "ongoing" || status === "completed") filters.status = status;
      if (year) filters.year = year;
      if (season) filters.season = season;

      const result = await searchAnime(filters, page, perPage);
      return NextResponse.json({
        items: result.items,
        page: result.page,
        hasNextPage: result.hasNextPage,
        source: result.source,
        sources: result.sources,
        filters,
      });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat metadata anime" },
      { status: 500 }
    );
  }
}