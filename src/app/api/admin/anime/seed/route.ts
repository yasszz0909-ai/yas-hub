import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { recordAdminAuditLog } from "@/lib/admin-audit";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { ANIME_STREAMING_SOURCES } from "@/lib/anime/sources.config";
import { getSourceHealth } from "@/lib/anime/health";
import {
  getAnimeSeedStats,
  resolveMappingStep,
  seedCatalogStep,
  type SeedProvider,
} from "@/lib/anime/seed";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const sourceIds = ANIME_STREAMING_SOURCES.map((source) => source.id);
  const [stats, health] = await Promise.all([
    getAnimeSeedStats(),
    getSourceHealth(sourceIds),
  ]);

  return NextResponse.json({
    stats,
    health: health.data,
    healthSchemaReady: health.schemaReady,
    sources: ANIME_STREAMING_SOURCES.map((source) => ({
      id: source.id,
      name: source.name,
      configured: Boolean(source.baseUrl),
      priority: source.priority,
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
    action?: string;
    provider?: string;
    page?: number;
    maxPages?: number;
    limit?: number;
    cursorMalId?: number;
  }>(request);
  if (!parsed.ok || !parsed.data) {
    return parsed.response ?? NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const body = parsed.data;
  const action = body.action;

  if (action !== "seed" && action !== "resolve") {
    return NextResponse.json(
      { error: 'Aksi tidak dikenal. Gunakan "seed" atau "resolve".' },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  if (action === "seed") {
    const provider: SeedProvider = body.provider === "jikan" ? "jikan" : "anilist";
    const result = await seedCatalogStep({
      provider,
      page: typeof body.page === "number" ? body.page : 1,
      maxPages: typeof body.maxPages === "number" ? body.maxPages : undefined,
    });

    await recordAdminAuditLog(supabase, {
      adminUserId: adminCheck.userId!,
      action: "SEED_ANIME_CATALOG",
      resourceType: "anime_hub",
      resourceId: `seed:${provider}`,
      afterData: {
        provider,
        pagesProcessed: result.pagesProcessed,
        processed: result.processed,
        upserted: result.upserted,
        nextPage: result.nextPage,
        catalogTotal: result.catalogTotal,
        error: result.error ?? null,
      },
    });

    return NextResponse.json({
      ok: result.ok,
      result,
      stats: await getAnimeSeedStats(),
    });
  }

  const result = await resolveMappingStep({
    limit: typeof body.limit === "number" ? body.limit : undefined,
    cursorMalId: typeof body.cursorMalId === "number" ? body.cursorMalId : 0,
  });

  await recordAdminAuditLog(supabase, {
    adminUserId: adminCheck.userId!,
    action: "RESOLVE_ANIME_STREAMING",
    resourceType: "anime_hub",
    resourceId: "streaming-resolver",
    afterData: {
      processed: result.processed,
      resolved: result.resolved,
      unavailable: result.unavailable,
      ambiguous: result.ambiguous,
      nextCursor: result.nextCursor,
      hasMore: result.hasMore,
      error: result.error ?? null,
    },
  });

  return NextResponse.json({
    ok: result.ok,
    result,
    stats: await getAnimeSeedStats(),
  });
}
