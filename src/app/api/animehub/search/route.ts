import { NextRequest, NextResponse } from "next/server";

import { tursoSearchCatalog, type CatalogSort } from "@/lib/animehub/turso";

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
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("q") || "";
    const statusParam = url.searchParams.get("status") || "PLAYABLE";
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

    const result = await tursoSearchCatalog({
      text: q,
      publicationStatus: statusParam === "COMING_SOON" ? "COMING_SOON" : "PLAYABLE",
      page: parsePositiveInt(url.searchParams.get("page")) ?? 1,
      pageSize: parsePositiveInt(url.searchParams.get("pageSize")) ?? 24,
      sort: SORTS.includes(sortParam as "relevance" | CatalogSort)
        ? (sortParam as "relevance" | CatalogSort)
        : "relevance",
      year: parsePositiveInt(url.searchParams.get("year")) ?? null,
      genre: url.searchParams.get("genre"),
      type: url.searchParams.get("type"),
    });

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error searching catalog:", error);
    return NextResponse.json(
      { error: "Gagal mencari katalog" },
      { status: 500 }
    );
  }
}
