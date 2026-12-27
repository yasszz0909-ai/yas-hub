import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { getCatalogDetail } from "@/lib/anime/catalog";
import { hasVerifiedPlayback } from "@/lib/anime/playback";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ malId: string }> }
) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const { malId } = await params;
  const id = Number(malId);

  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
  }

  try {
    const [result, watchable] = await Promise.all([
      getCatalogDetail(id),
      hasVerifiedPlayback(id),
    ]);

    if (!result.data) {
      return NextResponse.json({ error: "Anime tidak ditemukan di katalog" }, { status: 404 });
    }

    return NextResponse.json({
      data: { ...result.data, watchable },
      schemaReady: result.schemaReady,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
