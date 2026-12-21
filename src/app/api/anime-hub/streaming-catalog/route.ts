import { NextRequest, NextResponse } from "next/server";
import { fetchAniListList } from "@/mini-apps/anime-hub/providers/metadata/anilist";
import { isAnimePlayable } from "@/mini-apps/anime-hub/services/metadata-service";
import type { AnimeListSort } from "@/mini-apps/anime-hub/services/metadata-service";

export const dynamic = "force-dynamic";

const TARGET_ITEMS = 24;
const MAX_SCAN_PAGES = 4;

/**
 * Katalog khusus judul yang sudah terverifikasi bisa diputar.
 * Memindai halaman AniList dari cursor `page`, lalu hanya mengembalikan item
 * yang streamnya sudah terverifikasi.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const cursor = Math.max(1, Math.trunc(Number(searchParams.get("page") ?? "1")));
    const kind = searchParams.get("kind") ?? "trending";
    const query = searchParams.get("query")?.trim() || undefined;
    const genre = searchParams.get("genre")?.trim() || undefined;
    const statusParam = searchParams.get("status") ?? "";
    const status =
      statusParam === "ongoing" || statusParam === "completed" ? statusParam : undefined;
    const yearRaw = searchParams.get("year");
    const year =
      yearRaw && Number.isFinite(Number(yearRaw)) ? Math.trunc(Number(yearRaw)) : undefined;

    let sort: AnimeListSort = "TRENDING_DESC";
    let statusFilter: "ongoing" | "completed" | undefined = status;
    let yearFilter = year;
    if (query || genre || status || year) {
      sort = "POPULARITY_DESC";
    } else if (kind === "popular") {
      sort = "POPULARITY_DESC";
    } else if (kind === "ongoing") {
      sort = "TRENDING_DESC";
      statusFilter = "ongoing";
    } else if (kind === "completed") {
      sort = "POPULARITY_DESC";
      statusFilter = "completed";
    } else if (kind === "recent") {
      sort = "START_DATE_DESC";
      yearFilter = new Date().getFullYear();
    }

    let apiPage = cursor;
    let hasNextPage = true;
    const items: Array<Record<string, unknown>> = [];

    for (
      let scanned = 0;
      scanned < MAX_SCAN_PAGES && items.length < TARGET_ITEMS && hasNextPage;
      scanned++
    ) {
      const result = await fetchAniListList({
        page: apiPage,
        perPage: 50,
        search: query,
        genre,
        status: statusFilter,
        year: yearFilter,
        sort,
      });
      apiPage += 1;
      hasNextPage = result.hasNextPage;

      for (const item of result.items) {
        // Anime yang belum rilis belum punya episode untuk ditonton.
        if (item.status === "upcoming") continue;
        if (isAnimePlayable(item.provider, item.id)) {
          items.push({ ...item, playable: true, streamingStatus: "available" });
        }
      }
    }

    return NextResponse.json({
      items,
      page: cursor,
      nextPage: apiPage,
      hasNextPage,
      source: "anilist",
      kind,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Gagal memuat katalog streaming anime",
      },
      { status: 500 }
    );
  }
}
