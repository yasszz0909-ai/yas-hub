import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { fetchCatalogFromSources } from "@/lib/anime/catalog";
import { normalizeTitle } from "@/lib/anime/failover";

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
    // Pencarian hanya memakai katalog metadata yang sudah tersaring. Sumber
    // streaming tidak dipakai sebagai hasil pencarian karena tidak membawa
    // genre/rating yang cukup untuk memastikan konten bukan dewasa.
    const catalogResult = await fetchCatalogFromSources({
      query,
      limit,
      offset,
      source,
    });

    return NextResponse.json({
      query,
      normalizedTitle: normalizeTitle(query),
      catalog: catalogResult.data,
      catalogSource: catalogResult.source,
      catalogSchemaReady: catalogResult.schemaReady,
      fallback: null,
      total: catalogResult.data.length,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
