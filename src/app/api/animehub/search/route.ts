import { NextRequest, NextResponse } from "next/server";

import { enforceRateLimit } from "@/lib/api-utils";
import { snapshotSearchPage } from "@/lib/animehub/snapshot";
import { tursoSearchCatalog, type CatalogSort } from "@/lib/animehub/turso";
import { SEARCH_RATE_LIMIT } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SORTS: ("relevance" | CatalogSort)[] = [
  "relevance",
  "popular",
  "newest",
  "title",
];

function parsePositiveInt(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export async function GET(request: NextRequest) {
  const rateLimited = await enforceRateLimit(request, SEARCH_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("q") || "";
    const statusParam = url.searchParams.get("status") || "ALL";
    const sortParam = url.searchParams.get("sort");

    if (q.trim().length === 0) {
      return NextResponse.json({
        items: [],
        total: 0,
        page: 1,
        pageSize: 24,
        totalPages: 1,
        version: 0,
      });
    }

    const sort =
      SORTS.includes(sortParam as "relevance" | CatalogSort)
        ? (sortParam as "relevance" | CatalogSort)
        : "relevance";
    const query = {
      text: q,
      publicationStatus:
        statusParam === "COMING_SOON"
          ? ("COMING_SOON" as const)
          : statusParam === "PLAYABLE"
            ? ("PLAYABLE" as const)
            : ("ALL" as const),
      page: parsePositiveInt(url.searchParams.get("page")) ?? 1,
      pageSize: parsePositiveInt(url.searchParams.get("pageSize")) ?? 24,
      sort,
      year: parsePositiveInt(url.searchParams.get("year")) ?? null,
      genre: url.searchParams.get("genre"),
      type: url.searchParams.get("type"),
    };

    const fromSnapshot = await snapshotSearchPage(query);
    const result = fromSnapshot ?? (await tursoSearchCatalog(query));

    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("Error searching catalog:", error);
    return NextResponse.json(
      { error: "Gagal mencari katalog" },
      { status: 500 }
    );
  }
}
