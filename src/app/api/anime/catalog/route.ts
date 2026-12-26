import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { fetchCatalogFromSources, CatalogSearchParams } from "@/lib/anime/catalog";

export async function GET(request: NextRequest) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || searchParams.get("query") || undefined;
  const limit = searchParams.get("limit") ? Number(searchParams.get("limit")) : undefined;
  const offset = searchParams.get("offset") ? Number(searchParams.get("offset")) : undefined;
  const source = searchParams.get("source") || undefined;
  const genre = searchParams.get("genre") || undefined;
  const status = searchParams.get("status") || undefined;
  const season = searchParams.get("season") || undefined;
  const year = searchParams.get("year") ? Number(searchParams.get("year")) : undefined;
  const sort = searchParams.get("sort") || undefined;

  const params: CatalogSearchParams = { query, limit, offset, source, genre, status, season, year, sort };

  try {
    const result = await fetchCatalogFromSources(params);

    return NextResponse.json({
      data: result.data,
      count: result.data.length,
      source: result.source,
      schemaReady: result.schemaReady,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
