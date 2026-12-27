import { after } from "next/server";

import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

import { ANIMEHUB_SOURCE, TICK_BUDGET_MS, TICK_LEASE_MS } from "./config";
import {
  acquireSyncLease,
  finishSyncRun,
  releaseSyncLease,
  startSyncRun,
  type SyncStateRow,
} from "./db";
import {
  discoverPage,
  syncNextAnime,
  unsyncedBacklog,
  verifyOneEpisode,
} from "./pipeline";
import type { SourceSection } from "./adapter";

interface DiscoveryCursor {
  completedPage: number;
  ongoingPage: number;
  completedDone: boolean;
  ongoingDone: boolean;
  lastSection: SourceSection | null;
}

interface TickStats {
  processed: number;
  published: number;
  failed: number;
  steps: string[];
}

function readCursor(state: SyncStateRow): DiscoveryCursor {
  const raw = state.cursor ?? {};
  return {
    completedPage: typeof raw.completedPage === "number" ? raw.completedPage : 1,
    ongoingPage: typeof raw.ongoingPage === "number" ? raw.ongoingPage : 1,
    completedDone: raw.completedDone === true,
    ongoingDone: raw.ongoingDone === true,
    lastSection:
      raw.lastSection === "ongoing"
        ? "ongoing"
        : raw.lastSection === "completed"
          ? "completed"
          : null,
  };
}

function nextSection(cursor: DiscoveryCursor): SourceSection | null {
  if (cursor.completedDone && cursor.ongoingDone) return null;
  if (cursor.lastSection === "completed") {
    return cursor.ongoingDone ? "completed" : "ongoing";
  }
  return cursor.completedDone ? "ongoing" : "completed";
}

function pageFor(cursor: DiscoveryCursor, section: SourceSection): number {
  return section === "completed" ? cursor.completedPage : cursor.ongoingPage;
}

function markDiscovery(cursor: DiscoveryCursor, section: SourceSection, hasNext: boolean): void {
  if (section === "completed") {
    if (hasNext) cursor.completedPage += 1;
    else cursor.completedDone = true;
  } else {
    if (hasNext) cursor.ongoingPage += 1;
    else cursor.ongoingDone = true;
  }
  cursor.lastSection = section;
}

async function discoverOne(cursor: DiscoveryCursor): Promise<string | null> {
  const section = nextSection(cursor);
  if (!section) return null;
  const page = pageFor(cursor, section);
  const result = await discoverPage(section, page);
  markDiscovery(cursor, section, result.hasNextPage);
  return `discover:${section}:${page}:${result.items}`;
}

export interface TickOutcome {
  ran: boolean;
  reason?: string;
  processed?: number;
  failed?: number;
  steps?: string[];
}

export async function runMaintenanceTick(): Promise<TickOutcome> {
  if (!isSupabaseAdminConfigured()) {
    return { ran: false, reason: "Supabase admin belum dikonfigurasi" };
  }

  const owner = globalThis.crypto.randomUUID();
  const state = await acquireSyncLease(ANIMEHUB_SOURCE, owner, TICK_LEASE_MS);
  if (!state) return { ran: false, reason: "tick lain sedang berjalan" };

  const runId = await startSyncRun(ANIMEHUB_SOURCE, "traffic");
  const startedAt = Date.now();
  const cursor = readCursor(state);
  const stats: TickStats = { processed: 0, published: 0, failed: 0, steps: [] };
  let lastError: string | null = null;
  let sourceFailed = false;

  try {
    // Verification comes first: a slow detail refresh used to consume the whole
    // budget and leave every episode PENDING forever.
    if (Date.now() - startedAt < TICK_BUDGET_MS) {
      const verification = await verifyOneEpisode({ includeVerifiedDue: true });
      if (verification) {
        stats.processed += 1;
        if (verification.ok) stats.steps.push(`verify:${verification.episodeId}:ok`);
        else {
          stats.failed += 1;
          stats.steps.push(`verify:${verification.episodeId}:fail`);
        }
      }
    }

    if (Date.now() - startedAt < TICK_BUDGET_MS) {
      try {
        const detail = await syncNextAnime();
        if (detail) {
          stats.processed += 1;
          stats.steps.push(`detail:${detail.slug}:${detail.episodes}`);
        }
      } catch (error) {
        sourceFailed = true;
        throw error;
      }
    }

    if (Date.now() - startedAt < TICK_BUDGET_MS) {
      const backlog = await unsyncedBacklog();
      if (backlog < 8) {
        const step = await discoverOne(cursor);
        if (step) stats.steps.push(step);
      }
    }
  } catch (error) {
    lastError = error instanceof Error ? error.message : "Tick AnimeHub gagal";
  } finally {
    const now = Date.now();
    const backoffUntil = sourceFailed
      ? new Date(now + 2 * 60 * 1000).toISOString()
      : null;
    try {
      await releaseSyncLease(ANIMEHUB_SOURCE, owner, {
        cursor: cursor as unknown as Record<string, unknown>,
        nextRunAt: new Date(now + (sourceFailed ? 2 * 60 * 1000 : 12 * 1000)).toISOString(),
        backoffUntil,
        lastError,
      });
      await finishSyncRun(runId, {
        processed: stats.processed,
        published: stats.published,
        failed: stats.failed,
        detail: {
          durationMs: now - startedAt,
          steps: stats.steps,
          error: lastError,
        },
      });
    } catch {
      // The lease expires on its own; never fail a public request for this.
    }
  }

  return {
    ran: true,
    processed: stats.processed,
    failed: stats.failed,
    steps: stats.steps,
  };
}

/**
 * Traffic-triggered maintenance. There is intentionally no CRON entry: a
 * public request asks Next to run one bounded tick after the response.
 */
export function triggerMaintenanceAfterResponse(): void {
  if (!isSupabaseAdminConfigured()) return;
  after(() => {
    runMaintenanceTick().catch(() => undefined);
  });
}
