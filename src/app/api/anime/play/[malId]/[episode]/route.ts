import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { resolvePlayback } from "@/lib/anime/playback";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ malId: string; episode: string }> }
) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const { malId, episode } = await params;
  const id = Number(malId);
  const episodeNumber = Number(episode);

  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
  }

  if (!Number.isInteger(episodeNumber) || episodeNumber <= 0) {
    return NextResponse.json({ error: "Nomor episode tidak valid" }, { status: 400 });
  }

  try {
    const result = await resolvePlayback(id, episodeNumber);

    return NextResponse.json({
      data: result.data,
      schemaReady: result.schemaReady,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
