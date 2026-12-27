import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { getEpisodesByMalId } from "@/lib/anime/episodes";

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
    const result = await getEpisodesByMalId(id);

    return NextResponse.json({
      data: result.episodes,
      total: result.total,
      hasMore: result.hasMore,
      source: result.source,
      schemaReady: true,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
