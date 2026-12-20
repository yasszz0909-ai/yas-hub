import { NextRequest, NextResponse } from "next/server";
import { fetchAniListList } from "@/mini-apps/anime-hub/providers/metadata/anilist";
import { getPlayableEntry, isPlayable } from "@/mini-apps/anime-hub/catalog/playable-catalog";
import { getSourceTitleIndex, matchSourceTitle } from "@/lib/anime-stream/catalog-index";
import type { AnimeListSort } from "@/mini-apps/anime-hub/services/metadata-service";

export const dynamic = "force-dynamic";

const TARGET_ITEMS = 24;
const MAX_SCAN_PAGES = 4;

/** Cache hasil cocok/tidak per ID AniList; judul AniList tidak berubah. */
const matchCache = new Map<number, boolean>();

/**
 * Katalog khusus judul yang tersedia di sumber streaming Sub Indo.
 * Memindai halaman AniList dari cursor `page`, lalu hanya mengembalikan item
 * yang judulnya cocok dengan indeks Otakudesu/Samehadaku/Nimegami.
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

    const index = await getSourceTitleIndex();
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
        const staticPlayable = isPlayable(getPlayableEntry(item.provider, item.id));
        let matched = index.entries.length > 0 ? matchCache.get(item.id) : undefined;
        if (matched === undefined) {
          matched = Boolean(
            matchSourceTitle([item.title, item.titleEnglish, ...item.synonyms], index)
          );
          if (index.entries.length > 0) {
            if (matchCache.size >= 5000) matchCache.clear();
            matchCache.set(item.id, matched);
          }
        }
        if (matched || staticPlayable) {
          items.push({ ...item, playable: true });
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
