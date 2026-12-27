import fs from "node:fs";
import path from "node:path";

import { ANIMEHUB_SOURCE } from "../src/lib/animehub/config";
import {
  acquireSyncLease,
  finishSyncRun,
  releaseSyncLease,
  renewSyncLease,
  startSyncRun,
} from "../src/lib/animehub/db";
import {
  discoverPage,
  syncNextAnime,
  verifyOneEpisode,
} from "../src/lib/animehub/pipeline";
import type { SourceSection } from "../src/lib/animehub/adapter";
import { isSupabaseAdminConfigured } from "../src/lib/supabase/admin";

const LEASE_MS = 2 * 60 * 1000;
const DEFAULT_TARGET = 50;

function loadLocalEnv(): void {
  for (const filename of [".env.local", ".env"]) {
    const file = path.join(process.cwd(), filename);
    if (fs.existsSync(file)) {
      try {
        process.loadEnvFile(file);
      } catch {
        // Existing environment variables still take precedence.
      }
    }
  }
}

function readOption(name: string): string | null {
  const prefix = `--${name}=`;
  const inline = process.argv.find((arg) => arg.startsWith(prefix));
  if (inline) return inline.slice(prefix.length);
  const index = process.argv.indexOf(`--${name}`);
  if (index >= 0) return process.argv[index + 1] ?? null;
  return null;
}

function parseTarget(): number {
  const raw = readOption("target");
  const parsed = Number.parseInt(raw ?? String(DEFAULT_TARGET), 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 2000) {
    throw new Error("--target harus berupa angka 1 sampai 2000.");
  }
  return parsed;
}

function parseSections(): SourceSection[] {
  const raw = readOption("section") ?? "both";
  if (raw === "ongoing") return ["ongoing"];
  if (raw === "completed") return ["completed"];
  if (raw === "both") return ["ongoing", "completed"];
  throw new Error("--section harus ongoing, completed, atau both.");
}

async function acquireLeaseWithRetry(owner: string) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const state = await acquireSyncLease(ANIMEHUB_SOURCE, owner, LEASE_MS);
    if (state) return state;
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  return null;
}

async function main(): Promise<void> {
  loadLocalEnv();

  if (!isSupabaseAdminConfigured()) {
    throw new Error(
      "Supabase admin belum dikonfigurasi. Siapkan NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  const target = parseTarget();
  const sections = parseSections();
  const skipVerify = process.argv.includes("--skip-verify");
  const owner = globalThis.crypto.randomUUID();
  const initialState = await acquireLeaseWithRetry(owner).catch(() => null);
  if (!initialState) {
    throw new Error("Sinkronisasi lain masih memegang lease. Coba lagi beberapa menit lagi.");
  }

  const runId = await startSyncRun(ANIMEHUB_SOURCE, "seed");
  const startedAt = Date.now();
  let synced = 0;
  let attempted = 0;
  let verified = 0;
  let failed = 0;
  let page = 1;
  let lastError: string | null = null;

  console.log(
    `[seed] Mulai: target ${target} judul, source ${ANIMEHUB_SOURCE}, verifikasi ${skipVerify ? "dilewati" : "aktif"}.`
  );

  try {
    while (synced < target) {
      let discovered = 0;
      for (const section of sections) {
        try {
          const result = await discoverPage(section, page);
          discovered += result.items;
          console.log(
            `[seed] discover ${section} halaman ${page}: ${result.items} item${
              result.hasNextPage ? "" : " (habis)"
            }`
          );
        } catch (error) {
          failed += 1;
          lastError = error instanceof Error ? error.message : "Discover gagal";
          console.warn(`[seed] discover ${section} halaman ${page} gagal: ${lastError}`);
        }
      }

      if (discovered === 0) {
        console.log("[seed] Tidak ada kandidat baru; proses dihentikan.");
        break;
      }

      while (synced < target) {
        if (attempted >= target * 5 + 20) {
          throw new Error("Terlalu banyak percobaan sinkronisasi gagal.");
        }
        attempted += 1;

        let detail;
        try {
          detail = await syncNextAnime();
        } catch (error) {
          failed += 1;
          lastError = error instanceof Error ? error.message : "Detail gagal";
          console.warn(`[seed] detail gagal (${attempted}): ${lastError}`);
          continue;
        }
        if (!detail) {
          console.log("[seed] Backlog detail kosong; lanjut ke halaman berikutnya.");
          break;
        }

        synced += 1;
        console.log(
          `[seed] ${synced}/${target} ${detail.title} (${detail.episodes} episode)`
        );

        if (!skipVerify) {
          let verifiedThisAnime = 0;
          let failedThisAnime = 0;
          while (true) {
            const verification = await verifyOneEpisode({ animeId: detail.animeId });
            if (!verification) break;
            if (verification.ok) {
              verified += 1;
              verifiedThisAnime += 1;
            } else {
              failed += 1;
              failedThisAnime += 1;
              lastError = verification.message;
            }
          }
          console.log(
            `[seed]   verifikasi: ${verifiedThisAnime} lolos, ${failedThisAnime} gagal, total episode lolos ${verified}.`
          );
        }

        if (synced % 5 === 0) {
          const renewed = await renewSyncLease(ANIMEHUB_SOURCE, owner, LEASE_MS);
          if (!renewed) {
            throw new Error("Lease sinkronisasi diambil proses lain; seed dihentikan.");
          }
        }
      }

      page += 1;
    }
  } finally {
    try {
      await releaseSyncLease(ANIMEHUB_SOURCE, owner, {
        cursor: initialState.cursor,
        nextRunAt: new Date().toISOString(),
        backoffUntil: null,
        lastError,
      });
      await finishSyncRun(runId, {
        processed: synced,
        published: 0,
        failed,
        detail: {
          trigger: "seed",
          target,
          skipVerify,
          attempted,
          verifiedEpisodes: verified,
          durationMs: Date.now() - startedAt,
          error: lastError,
        },
      });
    } catch (error) {
      console.warn(
        `[seed] Gagal membersihkan catatan sinkronisasi: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  console.log(
    `[seed] Selesai: ${synced} judul diproses, ${verified} episode lolos, ${failed} kegagalan.`
  );
  console.log("[seed] Buka /apps/anime-hub untuk melihat katalog publik.");
}

main().catch((error) => {
  console.error(`[seed] GAGAL: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
