import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { recordAdminAuditLog } from "@/lib/admin-audit";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import {
  backfillPlayableBatch,
  getPlayableCoverageReport,
  syncAllInventories,
} from "@/lib/anime/playable-backfill";
import { INVENTORY_SOURCE_IDS, type InventorySourceId } from "@/lib/anime/source-inventory";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function parseSources(value: unknown): InventorySourceId[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const sources = value.filter((item): item is InventorySourceId =>
    INVENTORY_SOURCE_IDS.includes(item as InventorySourceId)
  );
  return sources.length > 0 ? sources : undefined;
}

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const report = await getPlayableCoverageReport();
  return NextResponse.json({ report });
}

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const parsed = await readSafeJsonBody<{
    action?: string;
    limit?: number;
    force?: boolean;
    sourceIds?: unknown;
  }>(request);
  if (!parsed.ok || !parsed.data) {
    return parsed.response ?? NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const { action } = parsed.data;
  if (action !== "sync-inventory" && action !== "backfill") {
    return NextResponse.json(
      { error: 'Aksi tidak dikenal. Gunakan "sync-inventory" atau "backfill".' },
      { status: 400 }
    );
  }

  if (action === "sync-inventory") {
    const sync = await syncAllInventories();
    return NextResponse.json({ ok: true, sync, report: await getPlayableCoverageReport() });
  }

  const result = await backfillPlayableBatch({
    limit: typeof parsed.data.limit === "number" ? parsed.data.limit : undefined,
    force: parsed.data.force === true,
    sourceIds: parseSources(parsed.data.sourceIds),
  });

  const supabase = await createClient();
  await recordAdminAuditLog(supabase, {
    adminUserId: adminCheck.userId!,
    action: "BACKFILL_ANIME_PLAYABLE",
    resourceType: "anime_hub",
    resourceId: "playable-backfill",
    afterData: {
      processed: result.processed,
      verified: result.verified,
      unavailable: result.unavailable,
      unmatched: result.unmatched,
      ambiguous: result.ambiguous,
      adult: result.adult,
      errors: result.errors,
      cursorBefore: result.cursorBefore,
      cursorAfter: result.cursorAfter,
      hasMore: result.hasMore,
      error: result.error ?? null,
    },
  });

  return NextResponse.json({
    ok: !result.error,
    result,
    report: await getPlayableCoverageReport(),
  });
}
