/**
 * Pelacakan kesehatan sumber stream.
 *
 * Dipakai untuk telemetri cakupan: mencatat sumber yang berhasil melayani
 * dan sumber yang gagal (timeout/exception). Sumber yang gagal beruntun
 * dinonaktifkan otomatis selama masa cooldown agar tidak memperlambat
 * permintaan berikutnya.
 *
 * Status disimpan di memori dan dipersist ke database Neon (tabel
 * `anime_source_health`) secara tertunda, lalu dimuat kembali saat proses
 * baru mulai. Bila database tidak dikonfigurasi, telemetri tetap jalan di
 * memori.
 */

import { ensureAnimeHubTables } from "../anime-hub-tables";
import { getNeonSql, isNeonConfigured } from "../neon/server";

export interface SourceHealth {
  successes: number;
  failures: number;
  consecutiveFailures: number;
  disabledUntil: number | null;
  lastError?: string;
  lastSuccessAt?: string;
  lastFailureAt?: string;
}

const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 10 * 60 * 1000;
const PERSIST_DELAY_MS = 2000;
const health = new Map<string, SourceHealth>();

let hydrated = false;
let hydratePromise: Promise<void> | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function getHealth(source: string): SourceHealth {
  let entry = health.get(source);
  if (!entry) {
    entry = {
      successes: 0,
      failures: 0,
      consecutiveFailures: 0,
      disabledUntil: null,
    };
    health.set(source, entry);
  }
  return entry;
}

function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function toMillis(value: unknown): number | null {
  if (!value) return null;
  if (value instanceof Date) return value.getTime();
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
}

/** Muat telemetri dari database sekali per proses. Gagal DB tidak melempar. */
export function hydrateSourceHealth(): Promise<void> {
  if (hydrated || !isNeonConfigured()) return Promise.resolve();
  if (hydratePromise) return hydratePromise;
  hydratePromise = (async () => {
    try {
      const sql = getNeonSql();
      await ensureAnimeHubTables(sql);
      const rows = (await sql`
        SELECT source, successes, failures, consecutive_failures,
               disabled_until, last_error, last_success_at, last_failure_at
        FROM anime_source_health
      `) as Array<Record<string, unknown>>;
      for (const row of rows) {
        const source = String(row.source ?? "").trim();
        if (!source) continue;
        // Jangan menimpa data yang sudah tercatat di memori proses ini.
        if (health.has(source)) continue;
        health.set(source, {
          successes: Number(row.successes ?? 0),
          failures: Number(row.failures ?? 0),
          consecutiveFailures: Number(row.consecutive_failures ?? 0),
          disabledUntil: toMillis(row.disabled_until),
          lastError: row.last_error ? String(row.last_error) : undefined,
          lastSuccessAt: toIso(row.last_success_at),
          lastFailureAt: toIso(row.last_failure_at),
        });
      }
      hydrated = true;
    } catch {
      // Database sementara tidak tersedia: coba lagi pada permintaan berikutnya.
    } finally {
      hydratePromise = null;
    }
  })();
  return hydratePromise;
}

/** Simpan seluruh status kesehatan ke database. Gagal DB diabaikan. */
export async function persistSourceHealth(): Promise<void> {
  if (!isNeonConfigured()) return;
  try {
    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    for (const [source, entry] of health.entries()) {
      const disabledUntil = entry.disabledUntil
        ? new Date(entry.disabledUntil).toISOString()
        : null;
      await sql`
        INSERT INTO anime_source_health (
          source, successes, failures, consecutive_failures, disabled_until,
          last_error, last_success_at, last_failure_at, updated_at
        ) VALUES (
          ${source},
          ${entry.successes},
          ${entry.failures},
          ${entry.consecutiveFailures},
          ${disabledUntil},
          ${entry.lastError ?? null},
          ${entry.lastSuccessAt ?? null},
          ${entry.lastFailureAt ?? null},
          NOW()
        )
        ON CONFLICT (source) DO UPDATE SET
          successes = EXCLUDED.successes,
          failures = EXCLUDED.failures,
          consecutive_failures = EXCLUDED.consecutive_failures,
          disabled_until = EXCLUDED.disabled_until,
          last_error = EXCLUDED.last_error,
          last_success_at = EXCLUDED.last_success_at,
          last_failure_at = EXCLUDED.last_failure_at,
          updated_at = NOW()
      `;
    }
  } catch {
    // Telemetri tetap ada di memori meskipun penyimpanan gagal.
  }
}

function schedulePersist(): void {
  if (!isNeonConfigured()) return;
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    void persistSourceHealth();
  }, PERSIST_DELAY_MS);
  // Jangan menahan proses tetap hidup hanya karena penulisan tertunda.
  (persistTimer as unknown as { unref?: () => void }).unref?.();
}

export function isSourceDisabled(source: string): boolean {
  const entry = health.get(source);
  if (!entry || !entry.disabledUntil) return false;
  if (Date.now() < entry.disabledUntil) return true;
  // Cooldown habis: reset pencacah kegagalan agar sumber dicoba lagi.
  entry.disabledUntil = null;
  entry.consecutiveFailures = 0;
  schedulePersist();
  return false;
}

export function recordSourceSuccess(source: string): void {
  const entry = getHealth(source);
  entry.successes += 1;
  entry.consecutiveFailures = 0;
  entry.disabledUntil = null;
  entry.lastSuccessAt = new Date().toISOString();
  schedulePersist();
}

export function recordSourceFailure(source: string, error?: string): void {
  const entry = getHealth(source);
  entry.failures += 1;
  entry.consecutiveFailures += 1;
  entry.lastError = error;
  entry.lastFailureAt = new Date().toISOString();
  if (entry.consecutiveFailures >= FAILURE_THRESHOLD) {
    entry.disabledUntil = Date.now() + COOLDOWN_MS;
  }
  schedulePersist();
}

export function listSourceHealth(): Record<string, SourceHealth> {
  const result: Record<string, SourceHealth> = {};
  for (const [source, entry] of health.entries()) {
    result[source] = { ...entry };
  }
  return result;
}

const PROBE_TTL_MS = 10 * 60 * 1000;
const probeCache = new Map<string, { ok: boolean; at: number }>();
const PROBE_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

/**
 * Uji apakah URL stream bisa diputar sebelum ditampilkan. Hasil di-cache 10 menit.
 * Hanya dipakai untuk URL langsung (mp4/hls/archive/proxy). Embed dan YouTube
 * dilewati (dianggap lolos) karena isinya tidak bisa diperiksa dari server.
 */
export async function probeStream(url: string): Promise<boolean> {
  if (!url) return false;
  // URL virtual (anipm://, megaplay://, dsb.) dan path lokal dianggap lolos.
  if (!/^https?:\/\//i.test(url)) return true;
  const cached = probeCache.get(url);
  if (cached && Date.now() - cached.at < PROBE_TTL_MS) return cached.ok;

  let ok = false;
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { "User-Agent": PROBE_USER_AGENT, Range: "bytes=0-1" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 200 || res.status === 206) {
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      // Tolak halaman blokir (HTML) yang menyamar jadi stream.
      if (ct === "" || !/text\/html/i.test(ct)) ok = true;
    }
    try {
      await res.arrayBuffer();
    } catch {
      // Abaikan kegagalan membaca body.
    }
  } catch {
    ok = false;
  }
  probeCache.set(url, { ok, at: Date.now() });
  return ok;
}

export function resetSourceHealth(source?: string): void {
  if (source) health.delete(source);
  else health.clear();
  schedulePersist();
}
