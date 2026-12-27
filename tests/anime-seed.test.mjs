import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("Base URL sumber streaming literal di kode, tanpa environment variable", () => {
  const streaming = read("src/lib/anime/streaming-sources.config.ts");
  const sources = read("src/lib/anime/sources.config.ts");
  const envExample = read(".env.example");

  assert.match(streaming, /STREAMING_SOURCE_BASE_URLS/);
  assert.match(streaming, /oploverz:\s*"https:\/\/wajik-anime-api-teal\.vercel\.app"/);
  assert.match(streaming, /otakudesu:\s*"https:\/\/otakudesu-api\.vercel\.app"/);
  assert.match(streaming, /animesail:\s*"https:\/\/anisail\.com"/);
  for (const key of ["sankavollereii", "sansekai", "akuari", "anitop", "consumet"]) {
    assert.match(streaming, new RegExp(`${key}:\\s*""`), `${key} harus tetap kosong (nonaktif)`);
  }
  assert.doesNotMatch(streaming, /process\.env/);
  assert.doesNotMatch(sources, /process\.env/);
  assert.doesNotMatch(sources, /ANIME_.*BASE_URL/);
  assert.doesNotMatch(envExample, /ANIME_.*BASE_URL|ANIME_SOURCE_/);
  assert.match(sources, /getStreamingSourceBaseUrl/);
  assert.match(sources, /isStreamingSourceConfigured/);
});

test("title-match runtime: penanda sekuel dipertahankan, ambang 0.7, ekstraksi episode", async () => {
  const tm = await import("../src/lib/anime/title-match.ts");
  assert.equal(tm.TITLE_MATCH_THRESHOLD, 0.7);

  assert.equal(tm.scoreTitleMatch("Shingeki no Kyojin", "Shingeki no Kyojin"), 1);
  assert.ok(
    tm.scoreTitleMatch("Shingeki no Kyojin", "Shingeki no Kyojin Season 3") < 0.7,
    "judul dasar vs season 3 harus di bawah ambang"
  );
  assert.ok(
    tm.scoreTitleMatch("Shingeki no Kyojin Season 2", "Shingeki no Kyojin Season 3") < 0.7,
    "season berbeda harus ditolak"
  );
  assert.ok(
    tm.scoreTitleMatch("Shingeki no Kyojin Season 2", "Shingeki no Kyojin Season 2") === 1
  );
  assert.ok(tm.scoreTitleMatch("Mob Psycho 100 II", "Mob Psycho 100") < 0.7);
  assert.equal(tm.scoreTitleMatch("Mob Psycho 100 II", "Mob Psycho 100 II"), 1);
  assert.ok(
    tm.scoreTitleMatch("Shingeki no Kyojin", "Shingeki no Kyojin: The Final Season") < 0.7
  );
  assert.ok(
    tm.scoreTitleMatch("Kaguya-sama wa Kokurasetai Part 2", "Kaguya-sama wa Kokurasetai") < 0.7
  );
  assert.ok(
    tm.scoreTitleMatch("Sousou no Frieren [Sub Indo]", "Sousou no Frieren") >= 0.7
  );

  assert.equal(tm.extractEpisodeNumber("Shingeki no Kyojin Season 3 - 12 [Sub Indo]"), 12);
  assert.equal(tm.extractEpisodeNumber("Sousou no Frieren Episode 5"), 5);
  assert.equal(tm.extractEpisodeNumber("Judul Tanpa Nomor"), null);
  assert.equal(
    tm.extractVideoBaseTitle("Sousou no Frieren Episode 5 [Sub Indo]").toLowerCase(),
    "sousou no frieren"
  );

  const best = tm.pickBestMatch("Sousou no Frieren", [
    { title: "Sousou no Frieren" },
    { title: "Sousou no Frieren Season 2" },
  ]);
  assert.equal(best.best?.title, "Sousou no Frieren");
  assert.equal(best.ambiguous, false);

  const duplicate = tm.pickBestMatch("Sousou no Frieren", [
    { title: "Sousou no Frieren" },
    { title: "Sousou no Frieren [Batch]" },
  ]);
  assert.equal(duplicate.ambiguous, false, "judul sama setelah normalisasi bukan ambigu");

  const longQuery = Array.from({ length: 20 }, (_, i) => `tok${i}`).join(" ");
  const ambiguous = tm.pickBestMatch(longQuery, [
    { title: longQuery },
    { title: `${longQuery} extra` },
  ]);
  assert.equal(ambiguous.ambiguous, true, "dua judul berbeda dengan skor berdekatan = ambigu");
});

test("Seed katalog & resolver: target publikasi metadata dimatikan, batch terbatas, writer service role, upsert mal_id", () => {
  const seed = read("src/lib/anime/seed.ts");
  assert.match(seed, /CATALOG_SEED_TARGET = 0/);
  assert.match(seed, /ANILIST_SEED_PAGE_SIZE = 50/);
  assert.match(seed, /JIKAN_SEED_PAGE_SIZE = 25/);
  assert.match(seed, /CATALOG_UPSERT_CHUNK = 500/);
  assert.match(seed, /MAX_SEED_PAGES_PER_CALL = 10/);
  assert.match(seed, /MAX_RESOLVE_PER_CALL = 12/);
  assert.match(seed, /onConflict:\s*"mal_id"/);
  assert.match(seed, /getAnimeDbWriter/);
  assert.match(seed, /\.gt\("mal_id", cursor\)/);
  assert.match(seed, /resolveAnimeStream/);
  assert.match(seed, /refreshAiringCatalogStep/);
  assert.match(seed, /cleanupExpiredNegativeCache/);
  assert.doesNotMatch(seed, /createClient\(\)/, "seed tidak boleh memakai klien sesi untuk menulis");

  const mappers = read("src/lib/anime/catalog-mappers.ts");
  assert.match(mappers, /mapAniListMediaToRow/);
  assert.match(mappers, /mapJikanAnimeToRow/);
  assert.match(mappers, /dedupeCatalogRows/);
  assert.match(mappers, /idMal/);
  assert.match(mappers, /mal_id/);

  const writer = read("src/lib/anime/db-writer.ts");
  assert.match(writer, /import "server-only"/);
  assert.match(writer, /createAdminClient/);
  assert.doesNotMatch(writer, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
});

test("Failover: DB-first, negative cache 7 hari, gelombang paralel 2, budget 6 dtk, circuit-skip", () => {
  const failover = read("src/lib/anime/failover.ts");
  assert.match(failover, /NEGATIVE_CACHE_TTL_MS = 7 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(failover, /SERIES_EPISODE_SENTINEL = 0/);
  assert.match(failover, /FAILOVER_WAVE_SIZE = 2/);
  assert.match(failover, /FAILOVER_PER_SOURCE_TIMEOUT_MS = 2500/);
  assert.match(failover, /FAILOVER_TOTAL_BUDGET_MS = 6000/);
  assert.match(failover, /export async function resolveAnimeStream/);
  assert.match(failover, /export async function getEpisodeFromSource/);
  assert.match(failover, /export async function saveStreamingSourceMapping/);
  assert.match(failover, /export async function getStreamingMappingsByMalId/);
  assert.match(failover, /export async function recordSourceCheck/);
  assert.match(failover, /getCircuitOpenSourceIds/);
  assert.match(failover, /onConflict:\s*"mal_id,source_id,episode_number"/);
  assert.match(failover, /status:\s*"unavailable"/);
  assert.match(failover, /status:\s*"ambiguous"/);
  assert.match(failover, /getAnimeDbWriter/);
  assert.doesNotMatch(
    failover,
    /\.from\("anime_streaming_source_mapping"\)\s*\.insert/,
    "tulis mapping hanya lewat upsert + db writer"
  );

  const index = failover.indexOf("getStreamingMappingsByMalId");
  const live = failover.indexOf("runLiveFailover(title, episodeNumber, sources");
  assert.ok(index > 0 && live > index, "mapping DB harus dicek sebelum failover live");
});

test("YouTube embed memakai youtube-nocookie dan facade klik-untuk-putar", () => {
  const youtube = read("src/lib/anime/youtube.ts");
  assert.match(youtube, /youtube-nocookie\.com/);
  assert.match(youtube, /index/);

  const player = read("src/mini-apps/anime-hub/components/EpisodePlayer.tsx");
  assert.match(player, /"use client"/);
  assert.match(player, /useState/);
  assert.match(player, /started \? \(/);
  assert.match(player, /i\.ytimg\.com/);
  assert.match(player, /Sumber Cadangan/);

  const playback = read("src/lib/anime/playback.ts");
  assert.match(playback, /type: "fallback"/);
  assert.match(playback, /hasVerifiedPlayback/);
  assert.match(playback, /\.eq\("status", "resolved"\)/);
});

test('Badge "Bisa Ditonton" hanya dari mapping terverifikasi', () => {
  const route = read("src/app/api/anime/catalog/[malId]/route.ts");
  assert.match(route, /hasVerifiedPlayback/);
  assert.match(route, /watchable/);

  const detail = read("src/mini-apps/anime-hub/components/DetailView.tsx");
  assert.match(detail, /const canPlay = detail\.watchable === true/);
  assert.match(detail, /Bisa Ditonton/);
  assert.doesNotMatch(detail, /const canPlay =\s*Boolean\(detail\.episodes/);

  const api = read("src/mini-apps/anime-hub/api.ts");
  assert.match(api, /watchable/);
});

test("Stream API: episode opsional, YouTube lalu failover cadangan, tipe hasil lengkap", () => {
  const route = read("src/app/api/anime/stream/[malId]/route.ts");
  assert.match(route, /getYoutubeMappingForEpisode/);
  assert.match(route, /resolveAnimeStream/);
  assert.match(route, /getEpisodeFromSource/);
  assert.match(route, /type: "youtube"/);
  assert.match(route, /type: "fallback"/);
  assert.match(route, /type: "unavailable"/);
  assert.match(route, /searchParams\.get\("episode"\)/);
});

test("Admin AnimeHub: route terproteksi admin, rate limit, audit log, UI lengkap", () => {
  const seedRoute = read("src/app/api/admin/anime/seed/route.ts");
  assert.match(seedRoute, /checkAdminStatus/);
  assert.match(seedRoute, /ADMIN_RATE_LIMIT/);
  assert.match(seedRoute, /recordAdminAuditLog/);
  assert.match(seedRoute, /SEED_ANIME_CATALOG/);
  assert.match(seedRoute, /RESOLVE_ANIME_STREAMING/);
  assert.match(seedRoute, /action !== "seed" && action !== "resolve"/);

  const syncRoute = read("src/app/api/admin/anime/youtube-sync/route.ts");
  assert.match(syncRoute, /checkAdminStatus/);
  assert.match(syncRoute, /ADMIN_RATE_LIMIT/);
  assert.match(syncRoute, /SYNC_YOUTUBE_MAPPING/);

  const page = read("src/app/admin/anime/page.tsx");
  assert.match(page, /Seed hingga 5\.000 judul/);
  assert.match(page, /Jalankan Resolver/);
  assert.match(page, /Sinkron /);
  assert.match(page, /URL belum diisi/);
  assert.match(page, /Kesehatan Sumber/);

  const nav = read("src/app/admin/AdminNav.tsx");
  assert.match(nav, /\/admin\/anime/);
});

test("Migrasi 021/022/023: idempoten, RLS FORCE, anon hanya SELECT tabel publik, watchlist privat", () => {
  const m021 = read("supabase/migrations/20261228_021_anime_streaming_mapping_hardening.sql");
  assert.match(m021, /uq_anime_streaming_mapping_mal_source_ep/);
  assert.match(m021, /uq_anime_youtube_mapping_mal_channel_ep/);
  assert.match(m021, /add column if not exists status/);
  assert.match(m021, /match_score/);
  assert.match(m021, /last_error/);
  assert.match(m021, /gin_trgm_ops/);
  assert.match(m021, /force row level security/);
  assert.match(m021, /schema_migrations/);

  const m022 = read("supabase/migrations/20261229_022_anime_hub_public_read.sql");
  for (const table of [
    "anime_hub_catalog",
    "anime_youtube_mapping",
    "anime_streaming_source_mapping",
  ]) {
    assert.match(m022, new RegExp(`grant select on table public\\.${table} to anon`));
  }
  assert.match(m022, /revoke all on table public\.anime_hub_watchlist from anon/);
  assert.doesNotMatch(m022, /grant (insert|update|delete).* to anon/);
  assert.match(m022, /force row level security/);

  const m023 = read("supabase/migrations/20261230_023_anime_youtube_sync.sql");
  assert.match(m023, /match_score/);
  assert.match(m023, /video_title/);
  assert.match(m023, /channel_id/);
  assert.match(m023, /published_at/);
  assert.match(m023, /anime_youtube_sync_candidate/);
  assert.match(m023, /revoke all on table public\.anime_youtube_sync_candidate from public, anon, authenticated/);
  assert.match(m023, /force row level security/);
  assert.match(m023, /idx_anime_source_check_source_checked/);
});

test("Cron AnimeHub dilindungi CRON_SECRET dan terdaftar di vercel.json", () => {
  const cron = read("src/app/api/cron/anime/route.ts");
  assert.match(cron, /CRON_SECRET/);
  assert.match(cron, /Bearer \$\{secret\}/);
  assert.match(cron, /refreshAiringCatalogStep/);
  assert.match(cron, /resolveMappingStep/);
  assert.match(cron, /cleanupExpiredNegativeCache/);

  const vercel = JSON.parse(read("vercel.json"));
  assert.ok(
    Array.isArray(vercel.crons) && vercel.crons.some((c) => c.path === "/api/cron/anime"),
    "cron /api/cron/anime harus terdaftar di vercel.json"
  );
});
