/**
 * Hasil cek kesehatan sumber yang terakhir dijalankan.
 *
 * Disimpan di memori proses dan dipersist ke database Neon (tabel
 * `anime_source_checks`) bila database tersedia. Dengan begitu peringatan
 * pindah host tetap terlihat setelah halaman admin dimuat ulang.
 */

import { ensureAnimeHubTables } from "../anime-hub-tables";
import { getNeonSql, isNeonConfigured } from "../neon/server";

export interface SourceProbeResult {
  id: string;
  name: string;
  url: string;
  ok: boolean;
  status: number | null;
  latencyMs: number;
  error?: string;
  /** URL tujuan bila host sumber mengalihkan (301/302/307/308). */
  redirectTo?: string;
  /** True bila host tujuan berbeda dari host yang dipanggil. */
  hostChanged?: boolean;
  /** True bila host menolak permintaan (401/403/451): hidup, tetapi embed tak bisa dipakai. */
  blocked?: boolean;
  /** Contoh URL embed yang diuji (bila sumber punya embedPath). */
  embedUrl?: string;
  /** Status uji embed: ok / blocked / down. */
  embedStatus?: "ok" | "blocked" | "down";
}

export interface LastSourceCheck {
  checkedAt: string;
  results: SourceProbeResult[];
  /** Pesan bila seluruh proses cek gagal (bukan hanya satu sumber). */
  error?: string;
}

const ROW_ID = "last";
/** Riwayat cek disimpan 7 hari, lalu dibuang. */
export const HISTORY_DAYS = 7;

let last: LastSourceCheck | null = null;
let hydratePromise: Promise<void> | null = null;

function isProbeResult(value: unknown): value is SourceProbeResult {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === "string" && typeof row.name === "string" && typeof row.url === "string";
}

function parseLastCheck(payload: unknown, checkedAt: unknown): LastSourceCheck | null {
  try {
    const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
    // Format lama menyimpan array hasil saja; format baru menyimpan objek.
    const results = Array.isArray(parsed) ? parsed.filter(isProbeResult) : [];
    const error =
      parsed && !Array.isArray(parsed) && typeof (parsed as { error?: unknown }).error === "string"
        ? (parsed as { error: string }).error
        : undefined;
    if (results.length === 0 && !error) return null;
    const at = checkedAt instanceof Date ? checkedAt.toISOString() : String(checkedAt ?? "");
    return { checkedAt: at || new Date().toISOString(), results, ...(error ? { error } : {}) };
  } catch {
    return null;
  }
}

/** Simpan hasil cek terakhir. Gagal database tidak melempar. */
export async function saveLastSourceCheck(check: LastSourceCheck): Promise<void> {
  last = check;
  if (!isNeonConfigured()) return;
  try {
    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    await sql`
      INSERT INTO anime_source_checks (id, checked_at, payload)
      VALUES (
        ${ROW_ID},
        ${check.checkedAt},
        ${JSON.stringify({ results: check.results, error: check.error ?? null })}
      )
      ON CONFLICT (id) DO UPDATE SET
        checked_at = EXCLUDED.checked_at,
        payload = EXCLUDED.payload
    `;
    // Riwayat untuk tren di admin. Tabel dibuat oleh ensureAnimeHubTables.
    await sql`
      INSERT INTO anime_source_check_history (id, checked_at, payload)
      VALUES (
        ${crypto.randomUUID()},
        ${check.checkedAt},
        ${JSON.stringify({ results: check.results, error: check.error ?? null })}
      )
    `;
    await sql`
      DELETE FROM anime_source_check_history
      WHERE checked_at < NOW() - INTERVAL '7 days'
    `;
  } catch {
    // Hasil tetap tersimpan di memori proses ini.
  }
}

/** Ambil hasil cek terakhir, dari memori atau database. */
export async function getLastSourceCheck(): Promise<LastSourceCheck | null> {
  if (last) return last;
  if (!isNeonConfigured()) return null;
  if (hydratePromise) {
    await hydratePromise;
    return last;
  }
  hydratePromise = (async () => {
    try {
      const sql = getNeonSql();
      await ensureAnimeHubTables(sql);
      const rows = (await sql`
        SELECT checked_at, payload FROM anime_source_checks WHERE id = ${ROW_ID}
      `) as Array<Record<string, unknown>>;
      const row = rows[0];
      if (!row) return;
      last = parseLastCheck(row.payload, row.checked_at);
    } catch {
      // Database tidak tersedia: biarkan kosong.
    } finally {
      hydratePromise = null;
    }
  })();
  await hydratePromise;
  return last;
}

/** Kosongkan hasil cek (dipakai pengujian). */
export function resetLastSourceCheck(): void {
  last = null;
  hydratePromise = null;
}

/** Riwayat cek sumber, terbaru dulu. Dipakai halaman admin untuk melihat tren. */
export async function getSourceCheckHistory(limit = 48): Promise<LastSourceCheck[]> {
  if (!isNeonConfigured()) return [];
  try {
    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    const rows = (await sql`
      SELECT checked_at, payload FROM anime_source_check_history
      ORDER BY checked_at DESC
      LIMIT ${Math.max(1, Math.min(limit, 500))}
    `) as Array<Record<string, unknown>>;
    const out: LastSourceCheck[] = [];
    for (const row of rows) {
      const parsed = parseLastCheck(row.payload, row.checked_at);
      if (parsed) out.push(parsed);
    }
    return out;
  } catch {
    return [];
  }
}
