import { NextResponse } from "next/server";

import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function summarizeDetail(value: unknown): { durationMs: number | null; steps: string[] } | null {
  if (!value || typeof value !== "object") return null;
  const detail = value as Record<string, unknown>;
  const rawSteps = Array.isArray(detail.steps) ? detail.steps : [];
  const steps = rawSteps
    .filter((step): step is string => typeof step === "string")
    .map((step) => step.split(":")[0] ?? step)
    .slice(0, 20);
  return {
    durationMs: typeof detail.durationMs === "number" ? detail.durationMs : null,
    steps,
  };
}

/**
 * Read-only aggregate health check for the public catalog and maintenance loop.
 * It intentionally returns no source names, source URLs, stream URLs, or error text.
 */
export async function GET() {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: "AnimeHub belum dikonfigurasi." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const supabase = createAdminClient();

    const counts = await Promise.all([
      supabase.from("anime").select("id", { count: "exact", head: true }),
      supabase
        .from("anime")
        .select("id", { count: "exact", head: true })
        .eq("publication_status", "HIDDEN"),
      supabase
        .from("anime")
        .select("id", { count: "exact", head: true })
        .eq("publication_status", "COMING_SOON"),
      supabase
        .from("anime")
        .select("id", { count: "exact", head: true })
        .eq("publication_status", "PLAYABLE"),
      supabase.from("anime_episode").select("id", { count: "exact", head: true }),
      supabase
        .from("anime_episode")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "PENDING"),
      supabase
        .from("anime_episode")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "VERIFIED"),
      supabase
        .from("anime_episode")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "FAILED"),
      supabase
        .from("anime_stream")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "VERIFIED"),
      supabase.from("anime_sync_run").select("id", { count: "exact", head: true }),
    ]);

    for (const result of counts) {
      if (result.error) throw result.error;
    }

    const [
      animeTotal,
      animeHidden,
      animeComingSoon,
      animePlayable,
      episodesTotal,
      episodesPending,
      episodesVerified,
      episodesFailed,
      streamsVerified,
      runsTotal,
    ] = counts.map((result) => result.count ?? 0);

    const [stateResult, latestRunResult, lastCompletedRunResult] = await Promise.all([
      supabase
        .from("anime_sync_state")
        .select("last_run_at, next_run_at, last_error, lease_until, backoff_until")
        .limit(1)
        .maybeSingle(),
      supabase
        .from("anime_sync_run")
        .select("started_at, finished_at, processed, published, failed")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("anime_sync_run")
        .select("started_at, finished_at, processed, published, failed, detail")
        .not("finished_at", "is", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (stateResult.error) throw stateResult.error;
    if (latestRunResult.error) throw latestRunResult.error;
    if (lastCompletedRunResult.error) throw lastCompletedRunResult.error;

    const lastCompletedRun = lastCompletedRunResult.data
      ? {
          started_at: lastCompletedRunResult.data.started_at,
          finished_at: lastCompletedRunResult.data.finished_at,
          processed: lastCompletedRunResult.data.processed,
          published: lastCompletedRunResult.data.published,
          failed: lastCompletedRunResult.data.failed,
          detail: summarizeDetail(lastCompletedRunResult.data.detail),
        }
      : null;

    return NextResponse.json(
      {
        ok: true,
        generatedAt: new Date().toISOString(),
        deployedCommit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
        catalog: {
          total: animeTotal,
          hidden: animeHidden,
          comingSoon: animeComingSoon,
          playable: animePlayable,
        },
        episodes: {
          total: episodesTotal,
          pending: episodesPending,
          verified: episodesVerified,
          failed: episodesFailed,
        },
        streams: { verified: streamsVerified },
        maintenance: {
          runs: runsTotal,
          lastRunAt: stateResult.data?.last_run_at ?? null,
          nextRunAt: stateResult.data?.next_run_at ?? null,
          hasError: Boolean(stateResult.data?.last_error),
          leaseUntil: stateResult.data?.lease_until ?? null,
          backoffUntil: stateResult.data?.backoff_until ?? null,
          latestRun: latestRunResult.data ?? null,
          lastCompletedRun,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Status AnimeHub belum dapat dimuat." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
