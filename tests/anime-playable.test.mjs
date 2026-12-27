import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("migrasi 025 mempertahankan katalog dan menambah status playability", () => {
  const migration = read(
    "supabase/migrations/20270101_025_anime_playable_first.sql"
  );

  assert.match(migration, /add column if not exists is_published boolean not null default false/);
  assert.match(migration, /add column if not exists playability_status/);
  assert.match(migration, /add column if not exists playable_episode_count/);
  assert.match(migration, /create table if not exists public\.anime_source_inventory/);
  assert.match(migration, /create table if not exists public\.anime_catalog_sync_state/);
  assert.match(migration, /migrasi_bukti_mapping_lama/);
  assert.match(migration, /force row level security/);
  assert.match(migration, /notify pgrst, 'reload schema'/);
});

test("katalog publik hanya membaca judul published + verified + safe", () => {
  const catalog = read("src/lib/anime/catalog.ts");
  const api = read("src/app/api/anime/catalog/route.ts");

  assert.match(catalog, /\.eq\("is_published", true\)[\s\S]*\.eq\("playability_status", "verified"\)[\s\S]*\.eq\("is_safe", true\)[\s\S]*\.gt\("playable_episode_count", 0\)/);
  assert.match(api, /count: result\.count/);
  assert.doesNotMatch(catalog, /fetchDetailFromSources\(malId\);[\s\S]*upsertCatalogToCache/);
});

test("detail publik menampilkan hanya episode terverifikasi", () => {
  const episodes = read("src/lib/anime/episodes.ts");
  const failover = read("src/lib/anime/failover.ts");
  const picker = read("src/mini-apps/anime-hub/components/EpisodePicker.tsx");
  const detail = read("src/mini-apps/anime-hub/components/DetailView.tsx");

  assert.match(episodes, /getVerifiedEpisodesByMalId/);
  assert.doesNotMatch(episodes, /fetchJikanEpisodes/);
  assert.match(failover, /\.eq\("status", "resolved"\)[\s\S]*\.gt\("episode_number", 0\)/);
  assert.match(failover, /anime_youtube_mapping[\s\S]*is_official/);
  assert.match(picker, /Belum ada episode terverifikasi/);
  assert.match(detail, /pemutaran terverifikasi/);
});

test("backfill idempoten, memakai cursor, dan tidak meloloskan judul tanpa mapping", () => {
  const backfill = read("src/lib/anime/playable-backfill.ts");
  const inventory = read("src/lib/anime/source-inventory.ts");

  assert.match(backfill, /anime_catalog_sync_state/);
  assert.match(backfill, /BACKFILL_CURSOR_KEY/);
  assert.match(backfill, /findStrictMalMatch/);
  assert.match(backfill, /getEpisodeEmbedFromSourceDetail/);
  assert.match(backfill, /status: "verified"/);
  assert.match(backfill, /playability_status: "unavailable"/);
  assert.match(backfill, /playability_status: "verified"/);
  assert.match(inventory, /onConflict: "source_id,source_slug"/);
  assert.match(inventory, /isSupabaseSchemaMissingError/);
});

test("seed metadata tidak lagi menargetkan publikasi 5000 judul", () => {
  const seed = read("src/lib/anime/seed.ts");
  assert.match(seed, /CATALOG_SEED_TARGET = 0/);
  assert.doesNotMatch(seed, /CATALOG_SEED_TARGET = 5000/);
});

test("rekomendasi, library, dan katalog memakai filter playability yang sama", () => {
  for (const file of [
    "src/app/api/anime/recommendations/route.ts",
    "src/app/api/anime/library/route.ts",
  ]) {
    const content = read(file);
    assert.match(content, /\.eq\("is_published", true\)/);
    assert.match(content, /\.eq\("playability_status", "verified"\)/);
    assert.match(content, /\.eq\("is_safe", true\)/);
    assert.match(content, /\.gt\("playable_episode_count", 0\)/);
  }
});

test("pencocokan metadata memakai AniList lebih dulu dan menghormati rate limit", () => {
  const match = read("src/lib/anime/metadata-match.ts");
  assert.match(match, /name: "anilist"[\s\S]*name: "jikan"/);
  assert.match(match, /ANILIST_MIN_INTERVAL_MS/);
  assert.match(match, /response\.status === 429/);
  assert.match(match, /60_000/);
});

test("endpoint backfill hanya admin/cron dan bukan endpoint publik", () => {
  const admin = read("src/app/api/admin/anime/playable/route.ts");
  const cron = read("src/app/api/cron/anime/playable/route.ts");

  assert.match(admin, /checkAdminStatus\(\)/);
  assert.match(admin, /sync-inventory/);
  assert.match(admin, /backfill/);
  assert.match(admin, /recordAdminAuditLog/);
  assert.match(cron, /CRON_SECRET/);
  assert.match(cron, /syncAllInventories/);
  assert.match(cron, /backfillPlayableBatch/);
});

test("UI publik tidak membocorkan nama penyedia sumber", () => {
  const files = [
    "src/mini-apps/anime-hub/components/DetailView.tsx",
    "src/mini-apps/anime-hub/components/EpisodePicker.tsx",
    "src/mini-apps/anime-hub/components/EpisodeView.tsx",
    "src/mini-apps/anime-hub/components/EpisodePlayer.tsx",
    "src/mini-apps/anime-hub/components/CatalogView.tsx",
  ];

  for (const file of files) {
    const content = read(file);
    assert.doesNotMatch(
      content,
      /oploverz|otakudesu|animesail|anisail\.com|wajik-anime-api/i,
      `${file} tidak boleh menampilkan nama/url sumber`
    );
  }
});

test("total filter katalog berasal dari database, bukan jumlah halaman", () => {
  const catalog = read("src/lib/anime/catalog.ts");
  const client = read("src/mini-apps/anime-hub/api.ts");
  const view = read("src/mini-apps/anime-hub/components/CatalogView.tsx");

  assert.match(catalog, /count: typeof count === "number" \? count : safeData\.length/);
  assert.match(client, /total: typeof json\.count === "number" \? json\.count : items\.length/);
  assert.match(view, /items\.length < total/);
  assert.match(view, /dari \{total\} judul/);
});
