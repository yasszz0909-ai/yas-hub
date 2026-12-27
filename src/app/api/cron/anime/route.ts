import { NextRequest, NextResponse } from "next/server";
import {
  cleanupExpiredNegativeCache,
  refreshAiringCatalogStep,
  resolveMappingStep,
} from "@/lib/anime/seed";
import { sendEpisodeNotifications } from "@/lib/anime/notifications";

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

  // Batch kecil agar aman dari batas waktu serverless.
  const airing = await refreshAiringCatalogStep();
  const resolver = await resolveMappingStep({ limit: 6, cursorMalId: 0 });
  const cleanup = await cleanupExpiredNegativeCache();
  const notifications = await sendEpisodeNotifications();

  return NextResponse.json({
    ok: true,
    airing,
    resolver,
    cleanup,
    notifications,
    ranAt: new Date().toISOString(),
  });
}
