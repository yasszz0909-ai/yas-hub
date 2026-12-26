import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { fetchCatalogFromSources } from "@/lib/anime/catalog";
import { searchAnimeFallback, normalizeTitle } from "@/lib/anime/failover";

export async function GET(request: NextRequest) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || searchParams.get("query") || "";
  const limit = searchParams.get("limit") ? Number(searchParams.get("limit")) : undefined;
  const offset = searchParams.get("offset") ? Number(searchParams.get("offset")) : undefined;
  const source = searchParams.get("source") || undefined;

  if (!query.trim()) {
    return NextResponse.json({ error: "Query pencarian tidak boleh kosong" }, { status: 400 });
  }

  try {
    // Langkah 1: Cari di katalog metadata (Lapisan 1)
    const catalogResult = await fetchCatalogFromSources({
      query,
      limit,
      offset,
      source,
    });

    // Langkah 2: Jika tidak ada di katalog, coba failover streaming non-YouTube (Lapisan 3)
    let fallbackResult: { malId: number; titleRomaji: string; source: string; matchedViaNormalizedTitle: boolean } | null = null;

    if (catalogResult.data.length === 0) {
      const normalized = normalizeTitle(query);
      const fallback = await searchAnimeFallback(normalized);

      if (fallback) {
        fallbackResult = {
          malId: fallback.malId,
          titleRomaji: fallback.titleRomaji,
          source: fallback.source,
          matchedViaNormalizedTitle: fallback.matchedViaNormalizedTitle,
        };
      }
    }

    return NextResponse.json({
      query,
      normalizedTitle: normalizeTitle(query),
      catalog: catalogResult.data,
      catalogSource: catalogResult.source,
      catalogSchemaReady: catalogResult.schemaReady,
      fallback: fallbackResult,
      total: catalogResult.data.length + (fallbackResult ? 1 : 0),
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
