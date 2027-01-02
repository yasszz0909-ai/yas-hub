import { createHash } from "node:crypto";

import { createClient, type Client } from "@libsql/client";

/**
 * Penghitung kunjungan ringan tanpa PII.
 *
 * Menyimpan dua tabel agregat di database Turso AnimeHub:
 *  - site_visit_day(day, visitor): satu baris per pengunjung unik per hari
 *  - site_page_visit(day, path, hits): hitungan tampilan per halaman
 *
 * `visitor` adalah hash SHA-256 dari (hari, IP, user-agent, garam) dan tidak
 * dapat dibalik. Tidak ada cookie, tidak ada ID pengguna, tidak ada isi query.
 */

let client: Client | null = null;

function databaseUrl(): string | null {
  return process.env.ANIMEHUB_TURSO_URL || process.env.TURSO_DATABASE_URL || null;
}

export function isVisitStoreConfigured(): boolean {
  return Boolean(databaseUrl());
}

function getClient(): Client {
  if (!client) {
    const url = databaseUrl();
    if (!url) throw new Error("Turso URL belum diset");
    client = createClient({
      url,
      authToken:
        process.env.ANIMEHUB_TURSO_AUTH_TOKEN ||
        process.env.TURSO_AUTH_TOKEN ||
        undefined,
    });
  }
  return client;
}

let tablesReady: Promise<void> | null = null;

function ensureTables(): Promise<void> {
  if (!tablesReady) {
    tablesReady = (async () => {
      const sql = getClient();
      await sql.execute(
        "CREATE TABLE IF NOT EXISTS site_visit_day (day TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (day, visitor))"
      );
      await sql.execute(
        "CREATE TABLE IF NOT EXISTS site_page_visit (day TEXT NOT NULL, path TEXT NOT NULL, hits INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, path))"
      );
    })().catch((error) => {
      tablesReady = null;
      throw error;
    });
  }
  return tablesReady;
}

/** Tanggal WIB (UTC+7) sebagai YYYY-MM-DD. */
export function wibDay(now = Date.now()): string {
  return new Date(now + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function normalizeVisitPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  const trimmed = value.split("?")[0].split("#")[0].trim();
  if (!trimmed.startsWith("/")) return "/";
  return trimmed.slice(0, 180);
}

export function visitorHash(day: string, ip: string, userAgent: string): string {
  const salt = process.env.VISIT_HASH_SALT || "yashub-visit-v1";
  return createHash("sha256")
    .update(`${day}|${ip}|${userAgent}|${salt}`)
    .digest("hex")
    .slice(0, 32);
}

export async function recordVisit(args: {
  path: string;
  ip: string;
  userAgent: string;
  now?: number;
}): Promise<void> {
  await ensureTables();
  const day = wibDay(args.now);
  const visitor = visitorHash(day, args.ip, args.userAgent);
  const sql = getClient();
  await sql.execute({
    sql: "INSERT OR IGNORE INTO site_visit_day (day, visitor) VALUES (?, ?)",
    args: [day, visitor],
  });
  await sql.execute({
    sql: "INSERT INTO site_page_visit (day, path, hits) VALUES (?, ?, 1) ON CONFLICT(day, path) DO UPDATE SET hits = hits + 1",
    args: [day, args.path],
  });
}

export interface VisitSummary {
  days: { day: string; visitors: number; hits: number }[];
  visitorsTotal: number;
  hitsTotal: number;
  topPaths: { path: string; hits: number }[];
}

export async function visitSummary(days = 14): Promise<VisitSummary> {
  await ensureTables();
  const sql = getClient();
  const since = wibDay(Date.now() - days * 24 * 60 * 60 * 1000);

  const perDayVisitors = await sql.execute({
    sql: "SELECT day, COUNT(*) AS n FROM site_visit_day WHERE day >= ? GROUP BY day ORDER BY day DESC",
    args: [since],
  });
  const perDayHits = await sql.execute({
    sql: "SELECT day, SUM(hits) AS n FROM site_page_visit WHERE day >= ? GROUP BY day ORDER BY day DESC",
    args: [since],
  });
  const hitsByDay = new Map(
    perDayHits.rows.map((row) => [String(row.day), Number(row.n ?? 0)])
  );
  const dayRows = perDayVisitors.rows.map((row) => {
    const day = String(row.day);
    return { day, visitors: Number(row.n ?? 0), hits: hitsByDay.get(day) ?? 0 };
  });

  const totals = await sql.execute({
    sql: "SELECT COUNT(*) AS visitors FROM site_visit_day WHERE day >= ?",
    args: [since],
  });
  const hitsTotal = await sql.execute({
    sql: "SELECT COALESCE(SUM(hits), 0) AS n FROM site_page_visit WHERE day >= ?",
    args: [since],
  });
  const top = await sql.execute({
    sql: "SELECT path, SUM(hits) AS n FROM site_page_visit WHERE day >= ? GROUP BY path ORDER BY n DESC LIMIT 10",
    args: [since],
  });

  return {
    days: dayRows,
    visitorsTotal: Number(totals.rows[0]?.visitors ?? 0),
    hitsTotal: Number(hitsTotal.rows[0]?.n ?? 0),
    topPaths: top.rows.map((row) => ({
      path: String(row.path),
      hits: Number(row.n ?? 0),
    })),
  };
}
