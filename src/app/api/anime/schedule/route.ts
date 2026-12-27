import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { getAnimeSchedule, normalizeScheduleDay } from "@/lib/anime/schedule";

export async function GET(request: NextRequest) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const { searchParams } = new URL(request.url);
  const dayParam = searchParams.get("day");

  let day = null;
  if (dayParam) {
    day = normalizeScheduleDay(dayParam);
    if (!day) {
      return NextResponse.json(
        { error: "Hari tidak valid. Gunakan monday sampai sunday." },
        { status: 400 }
      );
    }
  }

  try {
    const result = await getAnimeSchedule({ day });

    return NextResponse.json({
      data: result.days,
      source: result.source,
      schemaReady: true,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
