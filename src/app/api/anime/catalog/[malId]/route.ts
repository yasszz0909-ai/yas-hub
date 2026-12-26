import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { getCatalogDetailFromCache } from "@/lib/anime/catalog";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ malId: string }> }
) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const { malId } = await params;
  const id = Number(malId);

  if (!id || id <= 0) {
    return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
  }

  try {
    const result = await getCatalogDetailFromCache(id);

    if (!result.schemaReady) {
      return NextResponse.json(
        {
          data: null,
          schemaReady: false,
          message: "Tabel anime_hub_catalog belum tersedia. Jalankan supabase/migrations/20261227_020_anime_hub.sql.",
        },
        { status: 200 }
      );
    }

    if (!result.data) {
      return NextResponse.json({ error: "Anime tidak ditemukan di katalog" }, { status: 404 });
    }

    return NextResponse.json({
      data: result.data,
      schemaReady: result.schemaReady,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
