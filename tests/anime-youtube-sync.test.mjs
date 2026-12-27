import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("Kanal YouTube resmi: hanya muse_id dan ani_one_id dengan ID terverifikasi", async () => {
  const config = read("src/lib/anime/youtube-channels.config.ts");
  assert.match(config, /muse_id/);
  assert.match(config, /ani_one_id/);
  assert.match(config, /UCxxnxya_32jcKj4yN1_kD7A/); // Muse Indonesia
  assert.match(config, /UCUn0hEbVJc273anl_0ozDMQ/); // Ani-One Indonesia

  const channels = await import("../src/lib/anime/youtube-channels.config.ts");
  assert.deepEqual(Object.keys(channels.YOUTUBE_CHANNELS).sort(), ["ani_one_id", "muse_id"]);
  for (const item of Object.values(channels.YOUTUBE_CHANNELS)) {
    assert.match(item.channelId, /^UC[A-Za-z0-9_-]{22}$/);
  }
  assert.equal(channels.isOfficialYoutubeChannel("muse_id"), true);
  assert.equal(channels.isOfficialYoutubeChannel("ani_one_id"), true);
  assert.equal(channels.isOfficialYoutubeChannel("other"), false);
});

test("Sinkron YouTube hemat kuota: channels.list + playlistItems.list, tanpa search.list", () => {
  const sync = read("src/lib/anime/youtube-sync.ts");
  assert.match(sync, /YOUTUBE_SYNC_PAGE_SIZE = 50/);
  assert.match(sync, /YOUTUBE_SYNC_MAX_PAGES_PER_CALL = 2/);
  assert.match(sync, /YOUTUBE_SEARCH_QUOTA_COST = 100/);
  assert.match(sync, /"channels"/);
  assert.match(sync, /"playlistItems"/);
  assert.doesNotMatch(
    sync,
    /youtubeApi[^(]*\(\s*["']search["']/,
    "tidak boleh memanggil search.list"
  );
  assert.match(sync, /relatedPlaylists\?\.uploads/);
  assert.match(sync, /process\.env\.YOUTUBE_API_KEY/);
  assert.match(sync, /getAnimeDbWriter/);
  assert.match(sync, /onConflict:\s*"mal_id,channel,episode_number"/);
  assert.match(sync, /status:\s*"resolved"/);
  assert.match(sync, /is_official:\s*true/);
  assert.match(sync, /anime_youtube_sync_candidate/);
  assert.match(sync, /isOfficialYoutubeChannel/);
});

test("Pencocokan judul video ke katalog memakai ambang & sentinel episode 0", () => {
  const sync = read("src/lib/anime/youtube-sync.ts");
  assert.match(sync, /export function matchYoutubeVideoToCatalog/);
  assert.match(sync, /TITLE_MATCH_THRESHOLD/);
  assert.match(sync, /extractEpisodeNumber/);
  assert.match(sync, /extractVideoBaseTitle/);
  assert.match(sync, /episodeNumber:\s*Math\.max\(0, episodeNumber\)/);
  assert.match(sync, /top\.score - second\.score < 0\.05/);

  const tm = read("src/lib/anime/title-match.ts");
  assert.match(tm, /export function extractEpisodeNumber/);
  assert.match(tm, /export function extractVideoBaseTitle/);
});

test("Route admin sinkron YouTube terproteksi admin + audit log + rate limit", () => {
  const route = read("src/app/api/admin/anime/youtube-sync/route.ts");
  assert.match(route, /checkAdminStatus/);
  assert.match(route, /ADMIN_RATE_LIMIT/);
  assert.match(route, /recordAdminAuditLog/);
  assert.match(route, /SYNC_YOUTUBE_MAPPING/);
  assert.match(route, /syncYoutubeBatch/);
  assert.match(route, /Unauthorized/);
  assert.match(route, /403/);
});

test("Layanan YouTube tidak pernah membocorkan API key ke log/output", () => {
  const sync = read("src/lib/anime/youtube-sync.ts");
  assert.doesNotMatch(sync, /console\.log\([^)]*url/);
  assert.doesNotMatch(sync, /NEXT_PUBLIC_YOUTUBE/);
  assert.match(sync, /url\.searchParams\.set\("key", key\)/);
});
