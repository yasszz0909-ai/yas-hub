import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");

test("status tonton Watchlist sejalan antara tipe, route, dan migrasi 017", () => {
  const types = read("src/mini-apps/anime-hub/types.ts");
  for (const status of ["planned", "watching", "completed", "dropped"]) {
    assert.match(types, new RegExp(`"${status}"`));
  }
  assert.match(types, /isWatchStatus/);
  assert.match(read("src/app/api/anime-hub/library/route.ts"), /action === "status"/);
  assert.match(read("src/app/api/anime-hub/library/route.ts"), /episodes_watched/);
  assert.match(read("supabase/migrations/20261225_017_anime_hub_library_source.sql"), /anime_hub_watchlist_status_check/);
});

test("ekspor dan impor data akun memakai upsert dan batas ukuran", () => {
  const exportRoute = read("src/app/api/anime-hub/library/export/route.ts");
  assert.match(exportRoute, /Content-Disposition/);
  assert.match(exportRoute, /watchlist/);

  const importRoute = read("src/app/api/anime-hub/library/import/route.ts");
  assert.match(importRoute, /MAX_IMPORT_BYTES = 1024 \* 1024/);
  assert.match(importRoute, /onConflict: "user_id,provider,anime_id"/);
  assert.match(importRoute, /isMetadataProvider/);
});

test("rekomendasi GET membaca riwayat 90 hari dengan cache 10 menit", () => {
  const route = read("src/app/api/anime-hub/recommendations/route.ts");
  assert.match(route, /HISTORY_WINDOW_DAYS = 90/);
  assert.match(route, /USER_CACHE_TTL_MS = 10 \* 60 \* 1000/);
  assert.match(route, /export async function GET/);
  assert.match(route, /anime_hub_history/);
});

test("koreksi judul manual dihapus; pencocokan judul otomatis memakai penanda musim baku", () => {
  assert.equal(existsSync(join(root, "src/app/api/anime-hub/title-corrections/route.ts")), false);

  const watch = read("src/mini-apps/anime-hub/pages/WatchPage.tsx");
  assert.doesNotMatch(watch, /title-corrections/);
  assert.doesNotMatch(watch, /submitCorrection/);

  const admin = read("src/app/admin/anime/page.tsx");
  assert.doesNotMatch(admin, /corrections/);

  const overview = read("src/app/api/admin/anime/overview/route.ts");
  assert.doesNotMatch(overview, /anime_title_corrections/);

  const resolver = read("src/lib/anime-stream/resolver.ts");
  assert.match(resolver, /normalizeSeasonMarker/);
});

test("resume pemutar hanya dipakai bila label episode sama", () => {
  const watch = read("src/mini-apps/anime-hub/pages/WatchPage.tsx");
  assert.match(watch, /resumeEntry\.episodeLabel === episodeLabel/);
});

test("rekomendasi punya isi awal populer untuk pengguna baru", () => {
  const route = read("src/app/api/anime-hub/recommendations/route.ts");
  assert.match(route, /buildPopularFallback/);
  assert.match(route, /POPULAR_CACHE_TTL_MS = 30 \* 60 \* 1000/);
  const card = read("src/mini-apps/anime-hub/components/PersonalRecommendations.tsx");
  assert.match(card, /historyIds\.length === 0/);
});

test("pencarian katalog mencoba judul dasar bila kueri bermusim tidak menemukan apa pun", () => {
  const route = read("src/app/api/anime-hub/catalog/route.ts");
  assert.match(route, /seasonTitleVariants/);
  assert.match(route, /result\.items\.length === 0 && rawQuery/);
});

test("cek sumber berjalan sendiri tiap 30 menit lewat GitHub Actions", () => {
  const workflow = read(".github/workflows/anime-source-health.yml");
  assert.match(workflow, /cron: "\*\/30 \* \* \* \*"/);
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /Authorization: Bearer \$\{CRON_SECRET\}/);
  assert.match(workflow, /source-health\/check/);

  // Paket Vercel Hobby menolak jadwal 30 menit, jadi vercel.json tidak dipakai.
  assert.equal(existsSync("vercel.json"), false);

  const route = read("src/app/api/anime-hub/source-health/check/route.ts");
  assert.match(route, /CRON_SECRET/);
  assert.match(route, /export const maxDuration = 60/);
});

test("kegagalan seluruh proses cek sumber dicatat", () => {
  const route = read("src/app/api/anime-hub/source-health/check/route.ts");
  assert.match(route, /saveLastSourceCheck\(\{ checkedAt, results: \[\], error: message \}\)/);
  const store = read("src/lib/anime-stream/source-checks.ts");
  assert.match(store, /error\?: string/);
  const page = read("src/app/admin/kesehatan/page.tsx");
  assert.match(page, /setCheckError\(data\.lastSourceCheck\.error/);
});

test("hasil cek sumber terakhir disimpan dan dibaca diagnostik", () => {
  const store = read("src/lib/anime-stream/source-checks.ts");
  assert.match(store, /saveLastSourceCheck/);
  assert.match(store, /getLastSourceCheck/);
  assert.match(store, /anime_source_checks/);

  const checkRoute = read("src/app/api/anime-hub/source-health/check/route.ts");
  assert.match(checkRoute, /await saveLastSourceCheck/);

  const diagnostics = read("src/app/api/anime-hub/diagnostics/route.ts");
  assert.match(diagnostics, /lastSourceCheck: await getLastSourceCheck\(\)/);

  const page = read("src/app/admin/kesehatan/page.tsx");
  assert.match(page, /lastSourceCheck\.results/);

  const tables = read("src/lib/anime-hub-tables.ts");
  assert.match(tables, /CREATE TABLE IF NOT EXISTS anime_source_checks/);
});

test("cek sumber mencatat host tujuan dan memperingatkan pindah domain", () => {
  const route = read("src/app/api/anime-hub/source-health/check/route.ts");
  assert.match(route, /redirect: "manual"/);
  assert.match(route, /redirectTo/);
  assert.match(route, /hostChanged/);
  const page = read("src/app/admin/kesehatan/page.tsx");
  assert.match(page, /Host sumber pindah ke domain lain/);
});

test("pemeriksaan sumber terjadwal dilindungi CRON_SECRET dan admin", () => {
  const route = read("src/app/api/anime-hub/source-health/check/route.ts");
  assert.match(route, /CRON_SECRET/);
  assert.match(route, /checkAdminStatus/);
  assert.match(route, /recordSourceSuccess/);
  assert.match(route, /recordSourceFailure/);
  const page = read("src/app/admin/kesehatan/page.tsx");
  assert.match(page, /source-health\/check/);
  assert.match(read(".env.example"), /^CRON_SECRET=/m);
});

test("pemutar menyimpan kecepatan, punya pintasan, dan tombol laporan", () => {
  const helpers = read("src/mini-apps/anime-hub/player/usePlayerShortcuts.ts");
  assert.match(helpers, /anime-hub:player:v1/);
  assert.match(helpers, /PLAYBACK_RATES/);
  assert.match(helpers, /requestPictureInPicture/);

  const player = read("src/mini-apps/anime-hub/components/AnimePlayer.tsx");
  assert.match(player, /Laporkan salah putar/);
  assert.match(player, /\/api\/anime-hub\/reports/);
  assert.match(player, /matchedTitle/);
});

test("diagnostik AnimeHub hanya untuk admin", () => {
  const route = read("src/app/api/anime-hub/diagnostics/route.ts");
  assert.match(route, /checkAdminStatus/);
  assert.match(route, /schema_migrations/);
  assert.match(route, /app_error_logs/);
  assert.match(read("src/app/admin/AdminNav.tsx"), /\/admin\/kesehatan/);
});

test("rate limit bisa diwajibkan memakai Upstash", () => {
  const rateLimit = read("src/lib/rate-limit.ts");
  assert.match(rateLimit, /assertRateLimitBackend/);
  assert.match(rateLimit, /RATE_LIMIT_REQUIRE_UPSTASH/);
});

test("cek sumber menandai embed yang menolak (401/403/451) sebagai diblokir", () => {
  const route = read("src/app/api/anime-hub/source-health/check/route.ts");
  assert.match(route, /\[401, 403, 451\]/);
  assert.match(route, /blocked/);
  assert.match(read("src/lib/anime-stream/source-checks.ts"), /blocked\?: boolean/);
  const page = read("src/app/admin/kesehatan/page.tsx");
  assert.match(page, /diblokir/);
  assert.match(page, /embed menolak/);
});

test("riwayat cek sumber disimpan 7 hari dan tampil sebagai tren", () => {
  const tables = read("src/lib/anime-hub-tables.ts");
  assert.match(tables, /CREATE TABLE IF NOT EXISTS anime_source_check_history/);
  const store = read("src/lib/anime-stream/source-checks.ts");
  assert.match(store, /getSourceCheckHistory/);
  assert.match(store, /INTERVAL '7 days'/);
  const diagnostics = read("src/app/api/anime-hub/diagnostics/route.ts");
  assert.match(diagnostics, /sourceCheckHistory/);
  const page = read("src/app/admin/kesehatan/page.tsx");
  assert.match(page, /Tren 7 hari/);
});

test("hasil resolver mencatat jumlah sumber yang memberi kandidat", () => {
  const types = read("src/lib/anime-stream/types.ts");
  assert.match(types, /sourceCount\?: number/);
  const resolver = read("src/lib/anime-stream/resolver.ts");
  assert.match(resolver, /sourceCount: new Set/);
});

test("skor sumber terverifikasi tidak memakai varian tanpa penanda musim", () => {
  const resolver = read("src/lib/anime-stream/resolver.ts");
  assert.match(resolver, /const scoringTitles/);
  assert.match(resolver, /canPlay\(\{ queryTitle: query, sourceTitle \}\)/);
  assert.match(resolver, /kind: c\.type === "embed"/);
});
