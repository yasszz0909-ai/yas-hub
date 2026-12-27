import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { recordAdminAuditLog } from "@/lib/admin-audit";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { YOUTUBE_CHANNELS } from "@/lib/anime/youtube-channels.config";
import { getYoutubeMappingStats, syncYoutubeBatch } from "@/lib/anime/youtube-sync";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const stats = await getYoutubeMappingStats();
  return NextResponse.json({
    stats,
    youtubeApiConfigured: Boolean(process.env.YOUTUBE_API_KEY),
    channels: Object.entries(YOUTUBE_CHANNELS).map(([id, config]) => ({
      id,
      label: config.label,
      handle: config.handle,
      channelId: config.channelId,
    })),
  });
}

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const parsed = await readSafeJsonBody<{
    channel?: string;
    pageToken?: string | null;
    maxPages?: number;
  }>(request);
  if (!parsed.ok || !parsed.data) {
    return parsed.response ?? NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const { channel, pageToken, maxPages } = parsed.data;
  const result = await syncYoutubeBatch({
    channel: channel ?? "muse_id",
    pageToken: pageToken ?? null,
    maxPages,
  });

  const supabase = await createClient();
  await recordAdminAuditLog(supabase, {
    adminUserId: adminCheck.userId!,
    action: "SYNC_YOUTUBE_MAPPING",
    resourceType: "anime_hub",
    resourceId: `youtube:${channel ?? "muse_id"}`,
    afterData: {
      channel: result.channel ?? channel ?? null,
      scanned: result.scanned,
      matched: result.matched,
      skipped: result.skipped,
      pagesProcessed: result.pagesProcessed,
      quotaUnitsEstimated: result.quotaUnitsEstimated,
      error: result.error ?? null,
    },
  });

  return NextResponse.json({
    ok: result.ok,
    result,
    stats: await getYoutubeMappingStats(),
  });
}
