import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("filter ulasan menolak teks eksplisit", async () => {
  const safety = await import("../src/lib/anime/content-safety.ts");

  assert.equal(safety.containsExplicitReviewText("Ceritanya seru dan cocok ditonton keluarga."), false);
  assert.equal(safety.containsExplicitReviewText("Ini rekomendasi bokep anime"), true);
  assert.equal(safety.containsExplicitReviewText("HENTAI"), true);
  assert.equal(safety.containsExplicitReviewText(""), false);
});

test("migrasi 024 menambah pustaka, ulasan, notifikasi, dan event secara idempoten", () => {
  const migration = read(
    "supabase/migrations/20261231_024_anime_library_community.sql"
  );

  assert.match(migration, /add column if not exists score/);
  assert.match(migration, /add column if not exists is_favorite/);
  assert.match(migration, /create table if not exists public\.anime_review/);
  assert.match(migration, /create table if not exists public\.anime_episode_notification/);
  assert.match(migration, /create table if not exists public\.anime_event/);
  assert.match(migration, /grant update on table public\.anime_hub_watchlist to authenticated/);
  assert.match(migration, /force row level security/);
  assert.match(migration, /notify pgrst, 'reload schema'/);
});

test("API pustaka, rekomendasi, ulasan, event, dan cron baru terpasang", () => {
  const library = read("src/app/api/anime/library/route.ts");
  const recommendations = read("src/app/api/anime/recommendations/route.ts");
  const reviews = read("src/app/api/anime/reviews/route.ts");
  const events = read("src/app/api/anime/events/route.ts");
  const cron = read("src/app/api/cron/anime/route.ts");

  assert.match(library, /export async function GET/);
  assert.match(library, /export async function POST/);
  assert.match(recommendations, /personalized|personalisasi/i);
  assert.match(reviews, /containsExplicitReviewText/);
  assert.match(reviews, /rating between 1 and 10|rating < 1|rating > 10/);
  assert.match(events, /USER_MUTATION_RATE_LIMIT/);
  assert.match(events, /status: 202/);
  assert.match(cron, /sendEpisodeNotifications/);
});

test("pencarian pintar memakai saran judul dan filter musim/tahun", () => {
  const api = read("src/mini-apps/anime-hub/api.ts");
  const filters = read("src/mini-apps/anime-hub/components/CatalogFilters.tsx");
  const catalog = read("src/mini-apps/anime-hub/components/CatalogView.tsx");

  assert.match(api, /fetchSearchSuggestions/);
  assert.match(filters, /query\.length < 3/);
  assert.match(filters, /suggestion/i);
  assert.match(filters, /season/);
  assert.match(filters, /year/);
  assert.match(catalog, /recordAnimeEvent\("search"\)/);
});

test("pemutar mencatat event play tanpa membocorkan sumber ke UI", () => {
  const player = read("src/mini-apps/anime-hub/components/EpisodePlayer.tsx");
  const episode = read("src/mini-apps/anime-hub/components/EpisodeView.tsx");

  assert.match(player, /onStart\?:/);
  assert.match(player, /onStart\?\.\(\)/);
  assert.match(episode, /recordAnimeEvent\("play"/);
  assert.match(player, /Sumber Cadangan/);
  assert.doesNotMatch(player, /oploverz|otakudesu|animesail/i);
});

test("notifikasi episode menghormati preferensi MiniApp dan deduplikasi", () => {
  const notifications = read("src/lib/anime/notifications.ts");

  assert.match(notifications, /mini_app_enabled/);
  assert.match(notifications, /anime_episode_notification/);
  assert.match(notifications, /watching/);
  assert.match(notifications, /type: "mini_app"/);
});

test("manifest AnimeHub memuat rilis 2.0", () => {
  const manifest = JSON.parse(
    read("src/mini-apps/anime-hub/manifest.json")
  );

  assert.equal(manifest.version, "2.0.0");
  assert.ok(manifest.changelog.some((entry) => entry.version === "2.0.0"));
});
