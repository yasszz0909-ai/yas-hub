/**
 * Kesehatan sumber streaming AnimeHub dari tabel anime_source_check.
 * - Agregasi murni (24 jam & 7 hari) untuk dashboard admin.
 * - Circuit-skip: sumber berstatus merah dilewati failover/resolver.
 */

import { isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { getAnimeReader } from "./db-writer";

export type SourceCheckStatus = "ok" | "empty" | "timeout" | "error";
export type HealthLevel = "green" | "yellow" | "red";

export interface SourceCheckRow {
  source_id: string;
  status: SourceCheckStatus;
  response_time_ms: number | null;
  checked_at: string;
}

export interface SourceHealthSummary {
  sourceId: string;
  checks24h: number;
  okRate24h: number | null;
  avgLatencyMs24h: number | null;
  p95LatencyMs24h: number | null;
  checks7d: number;
  okRate7d: number | null;
  avgLatencyMs7d: number | null;
  p95LatencyMs7d: number | null;
  level: HealthLevel;
  circuitOpen: boolean;
}

const HOUR_MS = 60 * 60 * 1000;

function within(row: SourceCheckRow, startMs: number, endMs: number): boolean {
  const ts = Date.parse(row.checked_at);
  return Number.isFinite(ts) && ts >= startMs && ts <= endMs;
}

function percentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) return null;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return Math.round(sorted[index]);
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

interface WindowStats {
  checks: number;
  okRate: number | null;
  avgLatency: number | null;
  p95Latency: number | null;
}

function computeWindow(rows: SourceCheckRow[]): WindowStats {
  const checks = rows.length;
  if (checks === 0) {
    return { checks: 0, okRate: null, avgLatency: null, p95Latency: null };
  }
  const ok = rows.filter((row) => row.status === "ok").length;
  const latencies = rows
    .map((row) => row.response_time_ms)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0)
    .sort((a, b) => a - b);
  return {
    checks,
    okRate: Math.round((ok / checks) * 1000) / 1000,
    avgLatency: average(latencies),
    p95Latency: percentile(latencies, 0.95),
  };
}

/**
 * Hitung ringkasan kesehatan per sumber. Murni (tanpa I/O) agar mudah diuji.
 */
export function summarizeSourceHealth(
  rows: SourceCheckRow[],
  now: number = Date.now(),
  sourceIds: string[] = []
): SourceHealthSummary[] {
  const ids = new Set(sourceIds);
  for (const row of rows) ids.add(row.source_id);

  const summaries: SourceHealthSummary[] = [];
  for (const sourceId of ids) {
    const sourceRows = rows.filter((row) => row.source_id === sourceId);
    const rows24h = sourceRows.filter((row) => within(row, now - 24 * HOUR_MS, now));
    const rows7d = sourceRows.filter((row) => within(row, now - 7 * 24 * HOUR_MS, now));
    const stats24h = computeWindow(rows24h);
    const stats7d = computeWindow(rows7d);

    let level: HealthLevel = "yellow";
    if (stats24h.checks >= 3 && stats24h.okRate !== null) {
      if (stats24h.okRate >= 0.9) level = "green";
      else if (stats24h.okRate < 0.5) level = "red";
      else level = "yellow";
    } else if (stats24h.checks > 0 && stats24h.okRate !== null) {
      level = stats24h.okRate >= 0.9 ? "green" : "yellow";
    }

    summaries.push({
      sourceId,
      checks24h: stats24h.checks,
      okRate24h: stats24h.okRate,
      avgLatencyMs24h: stats24h.avgLatency,
      p95LatencyMs24h: stats24h.p95Latency,
      checks7d: stats7d.checks,
      okRate7d: stats7d.okRate,
      avgLatencyMs7d: stats7d.avgLatency,
      p95LatencyMs7d: stats7d.p95Latency,
      level,
      circuitOpen: level === "red",
    });
  }

  return summaries.sort((a, b) => a.sourceId.localeCompare(b.sourceId));
}

/**
 * Baca anime_source_check 7 hari terakhir dan hitung ringkasan.
 */
export async function getSourceHealth(sourceIds: string[] = []): Promise<{
  data: SourceHealthSummary[];
  schemaReady: boolean;
  hasData: boolean;
}> {
  const reader = await getAnimeReader();
  if (!reader) {
    return { data: [], schemaReady: false, hasData: false };
  }

  const since = new Date(Date.now() - 7 * 24 * HOUR_MS).toISOString();
  const { data, error } = await reader
    .from("anime_source_check")
    .select("source_id, status, response_time_ms, checked_at")
    .gte("checked_at", since)
    .order("checked_at", { ascending: false })
    .limit(5000);

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return { data: [], schemaReady: false, hasData: false };
    }
    return { data: [], schemaReady: true, hasData: false };
  }

  const rows = (data ?? []) as SourceCheckRow[];
  return {
    data: summarizeSourceHealth(rows, Date.now(), sourceIds),
    schemaReady: true,
    hasData: rows.length > 0,
  };
}

/**
 * ID sumber yang sedang merah (circuit-open). Sumber ini dilewati failover.
 */
export async function getCircuitOpenSourceIds(sourceIds: string[] = []): Promise<Set<string>> {
  const health = await getSourceHealth(sourceIds);
  return new Set(health.data.filter((item) => item.circuitOpen).map((item) => item.sourceId));
}
