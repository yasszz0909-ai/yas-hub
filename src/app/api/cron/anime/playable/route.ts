import { NextRequest, NextResponse } from "next/server";
import {
  backfillPlayableBatch,
  getPlayableCoverageReport,
  syncAllInventories,
} from "@/lib/anime/playable-backfill";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authorization = request.headers.get("authorization");
  if (authorization === `Bearer ${secret}`) return true;
  return request.headers.get("x-cron-secret") === secret;
}

export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET belum dikonfigurasi" }, { status: 503 });
  }
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reportBefore = await getPlayableCoverageReport();
  const shouldSync =
    reportBefore.inventoryTotal === 0 || request.nextUrl.searchParams.get("sync") === "1";
  const sync = shouldSync ? await syncAllInventories() : [];
  const backfill = await backfillPlayableBatch({ limit: 8 });

  return NextResponse.json({
    ok: !backfill.error,
    sync,
    backfill,
    report: await getPlayableCoverageReport(),
    ranAt: new Date().toISOString(),
  });
}
