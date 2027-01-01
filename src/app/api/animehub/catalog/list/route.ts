import { NextRequest, NextResponse } from "next/server";

import { snapshotListPage } from "@/lib/animehub/snapshot";
import {
  tursoListCatalog,
  tursoListCatalogPage,
  type CatalogSort,
} from "@/lib/animehub/turso";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SORTS: CatalogSort[] = ["random", "newest", "title", "popular"];

function parsePositiveInt(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status") || "ALL";
    const cursorParam = url.searchParams.get("cursor");
    const pageSizeParam = url.searchParams.get("pageSize");
    const pageParam = url.searchParams.get("page");
    const sortParam = url.searchParams.get("sort");
    const yearParam = url.searchParams.get("year");
    const genreParam = url.searchParams.get("genre");
    const typeParam = url.searchParams.get("type");

    if (!["ALL", "PLAYABLE", "COMING_SOON"].includes(statusParam)) {
      return NextResponse.json(
        { error: "Status tidak valid" },
        { status: 400 }
      );
    }

    const sort = SORTS.includes(sortParam as CatalogSort)
      ? (sortParam as CatalogSort)
      : "random";
    const pageSize = parsePositiveInt(pageSizeParam);
    const year = parsePositiveInt(yearParam);
    const genre = genreParam?.trim() || null;
    const type = typeParam?.trim() || null;
    const studio = url.searchParams.get("studio")?.trim() || null;
    const season = url.searchParams.get("season")?.trim() || null;

    if (pageParam || url.searchParams.has("sort") || year || genre || type || studio || season) {
      const fromSnapshot = await snapshotListPage({
        publicationStatus: statusParam as "ALL" | "PLAYABLE" | "COMING_SOON",
        page: parsePositiveInt(pageParam) ?? 1,
        pageSize,
        sort,
        year: year ?? null,
        genre,
        type,
        studio,
        season,
      });
      if (fromSnapshot) {
        return NextResponse.json(fromSnapshot, {
          headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
        });
      }
      const result = await tursoListCatalogPage({
        publicationStatus: statusParam as "ALL" | "PLAYABLE" | "COMING_SOON",
        page: parsePositiveInt(pageParam) ?? 1,
        pageSize,
        sort,
        year: year ?? null,
      });
      return NextResponse.json(result, {
        headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
      });
    }

    const result = await tursoListCatalog({
      publicationStatus: (statusParam === "ALL" ? "PLAYABLE" : statusParam) as
        | "PLAYABLE"
        | "COMING_SOON",
      cursor: cursorParam,
      pageSize,
    });

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error fetching catalog:", error);
    return NextResponse.json(
      { error: "Gagal memuat katalog" },
      { status: 500 }
    );
  }
}
