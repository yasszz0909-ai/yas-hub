import { NextRequest, NextResponse } from "next/server";

import { isVisitStoreConfigured, visitSummary } from "@/lib/analytics/visits";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!isVisitStoreConfigured()) {
    return NextResponse.json({ available: false }, { status: 503 });
  }

  const daysParam = Number.parseInt(
    request.nextUrl.searchParams.get("days") ?? "14",
    10
  );
  const days = Number.isFinite(daysParam)
    ? Math.min(Math.max(daysParam, 1), 90)
    : 14;

  try {
    const summary = await visitSummary(days);
    return NextResponse.json(
      { available: true, windowDays: days, ...summary },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch {
    return NextResponse.json({ available: false }, { status: 503 });
  }
}
