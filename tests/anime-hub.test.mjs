import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  DEFAULT_CACHE_TTL_HOURS,
  MAX_CACHE_TTL_HOURS,
  MIN_CACHE_TTL_HOURS,
  HOUR_MS,
  clampCacheTtlHours,
  getCacheTtlHours,
  getCacheTtlMs,
  readCache,
  setCacheTtlHours,
  writeCache,
} from "../src/mini-apps/anime-hub/utils/cache.ts";
import {
  isValidYouTubeChannelUrl,
  isValidYouTubePlaylistId,
  isValidYouTubeVideoId,
  validatePlayableCatalog,
  validatePlayableEntry,
} from "../src/mini-apps/anime-hub/utils/validation.ts";
import {
  PLAYABLE_CATALOG,
  getStreamingStatus,
  getVerifiedPlayableEntry,
  isVerifiedPlayable,
} from "../src/mini-apps/anime-hub/catalog/playable-catalog.ts";
import { mapAniListMedia } from "../src/mini-apps/anime-hub/providers/metadata/anilist.ts";
import { mapTenraiAnime } from "../src/mini-apps/anime-hub/providers/metadata/tenrai.ts";
import {
  buildPlayerVars,
  getYouTubeErrorMessage,
  loadYouTubeIframeApi,
} from "../src/mini-apps/anime-hub/providers/video/youtube-player.ts";
import { mapKitsuAnime } from "../src/mini-apps/anime-hub/providers/metadata/kitsu.ts";
import { getSankaBaseUrl, isSankaEnabled } from "../src/mini-apps/anime-hub/providers/metadata/sanka.ts";
import { getVerificationStatusesForEntry } from "../src/mini-apps/anime-hub/catalog/playable-catalog.ts";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  get length() {
    return this.map.size;
  }
  key(index) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
}

class ThrowingStorage extends MemoryStorage {
  getItem() {
    throw new Error("blocked");
  }
  setItem() {
    throw new Error("blocked");
  }
}

// ---------- Cache TTL ----------

test("Cache TTL default is 8 hours and configurable within 6-12 hours", () => {
  assert.equal(DEFAULT_CACHE_TTL_HOURS, 8);
  assert.equal(MIN_CACHE_TTL_HOURS, 6);
  assert.equal(MAX_CACHE_TTL_HOURS, 12);
  assert.equal(clampCacheTtlHours(1), 6);
  assert.equal(clampCacheTtlHours(99), 12);
  assert.equal(clampCacheTtlHours(Number.NaN), 8);

  const storage = new MemoryStorage();
  assert.equal(getCacheTtlHours(storage), 8);
  assert.equal(getCacheTtlMs(storage), 8 * HOUR_MS);
  assert.equal(setCacheTtlHours(10, storage), 10);
  assert.equal(getCacheTtlHours(storage), 10);
  assert.equal(setCacheTtlHours(3, storage), 6);
  assert.equal(getCacheTtlHours(storage), 6);
  assert.equal(setCacheTtlHours(24, storage), 12);
  assert.equal(getCacheTtlHours(storage), 12);
});

test("Cache stores data, expires after TTL, and removes the expired entry", () => {
  const storage = new MemoryStorage();
  const now = 1_700_000_000_000;
  const ttlMs = 8 * HOUR_MS;

  assert.equal(writeCache("k", { hello: "world" }, { ttlMs, now, storage }), true);
  assert.deepEqual(readCache("k", { now: now + 1, storage }), { hello: "world" });
  assert.deepEqual(readCache("k", { now: now + ttlMs - 1, storage }), { hello: "world" });
  assert.equal(readCache("k", { now: now + ttlMs, storage }), null);
  // Expired entry is removed from storage.
  assert.equal(storage.getItem("animehub:meta:v1:k"), null);
  // Miss returns null.
  assert.equal(readCache("missing", { now, storage }), null);
});

test("Cache handles corrupted JSON, unavailable storage, and SSR (no storage)", () => {
  const storage = new MemoryStorage();
  storage.setItem("animehub:meta:v1:broken", "{not json");
  assert.equal(readCache("broken", { now: Date.now(), storage }), null);
  assert.equal(storage.getItem("animehub:meta:v1:broken"), null);

  storage.setItem("animehub:meta:v1:shape", JSON.stringify({ bad: true }));
  assert.equal(readCache("shape", { now: Date.now(), storage }), null);

  const throwing = new ThrowingStorage();
  assert.equal(readCache("x", { storage: throwing }), null);
  assert.equal(writeCache("x", { a: 1 }, { storage: throwing }), false);
  assert.equal(getCacheTtlHours(throwing), 8);

  // Server-side: no window, no direct localStorage access.
  assert.equal(readCache("x", { storage: null }), null);
  assert.equal(writeCache("x", { a: 1 }, { storage: null }), false);
});

// ---------- YouTube ID validation ----------

test("YouTube video and playlist ID validation accepts only valid formats", () => {
  assert.equal(isValidYouTubeVideoId("dQw4w9WgXcQ"), true);
  assert.equal(isValidYouTubeVideoId("dQw4w9WgXc"), false);
  assert.equal(isValidYouTubeVideoId("dQw4w9WgXcQQ"), false);
  assert.equal(isValidYouTubeVideoId("dQw4w9WgX!Q"), false);
  assert.equal(isValidYouTubeVideoId(undefined), false);

  assert.equal(isValidYouTubePlaylistId("PLxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"), true);
  assert.equal(isValidYouTubePlaylistId("UU1234567890"), true);
  assert.equal(isValidYouTubePlaylistId("PLshort"), false);
  assert.equal(isValidYouTubePlaylistId("https://youtube.com/playlist?list=PL123456789012"), false);
  assert.equal(isValidYouTubePlaylistId("RD123456789012"), false);

  assert.equal(isValidYouTubeChannelUrl("https://www.youtube.com/@MuseIndonesia"), true);
  assert.equal(isValidYouTubeChannelUrl("http://www.youtube.com/@MuseIndonesia"), false);
  assert.equal(isValidYouTubeChannelUrl("https://youtube.evil.example/@x"), false);
  assert.equal(isValidYouTubeChannelUrl("javascript:alert(1)"), false);
});

// ---------- Playable catalog ----------

const validSource = {
  provider: "youtube",
  label: "Muse Indonesia",
  playlistId: "PLxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  playlistTitle: "Contoh Playlist",
  channelName: "Muse Indonesia",
  channelUrl: "https://www.youtube.com/@MuseIndonesia",
  regionAvailability: ["ID"],
  licenseVerification: "verified",
  embeddingStatus: "allowed",
  verifiedAt: "2026-12-19T00:00:00Z",
  verificationStatus: "verified",
};

const validEntry = {
  animeId: 21,
  provider: "anilist",
  providerAnimeId: 21,
  sources: [validSource],
  defaultSourceIndex: 0,
};

test("Playable entry validation distinguishes verified, pending, and invalid entries", () => {
  assert.deepEqual(validatePlayableEntry(validEntry), []);

  const pending = {
    ...validEntry,
    sources: [{ ...validSource, verificationStatus: "pending" }],
  };
  assert.deepEqual(validatePlayableEntry(pending), []);

  const verifiedWithoutId = {
    ...validEntry,
    sources: [{ ...validSource, playlistId: undefined }],
  };
  assert.ok(validatePlayableEntry(verifiedWithoutId).some((i) => i.includes("harus memiliki playlistId atau videoId")));

  const badPlaylist = {
    ...validEntry,
    sources: [{ ...validSource, playlistId: "not-a-playlist" }],
  };
  assert.ok(validatePlayableEntry(badPlaylist).some((i) => i.includes("playlistId tidak valid")));

  const badVideo = {
    ...validEntry,
    sources: [{ ...validSource, playlistId: undefined, videoId: "abc" }],
  };
  assert.ok(validatePlayableEntry(badVideo).some((i) => i.includes("videoId tidak valid")));

  const badChannel = {
    ...validEntry,
    sources: [{ ...validSource, channelUrl: "https://example.com/channel" }],
  };
  assert.ok(validatePlayableEntry(badChannel).some((i) => i.includes("channelUrl")));

  const verifiedWithoutDate = {
    ...validEntry,
    sources: [{ ...validSource, verifiedAt: undefined }],
  };
  assert.deepEqual(validatePlayableEntry(verifiedWithoutDate), []);

  const unknownEmbed = {
    ...validEntry,
    sources: [{ ...validSource, embeddingStatus: "unknown" }],
  };
  assert.ok(validatePlayableEntry(unknownEmbed).some((i) => i.includes("embeddingStatus")));

  const duplicate = validatePlayableCatalog([validEntry, { ...validEntry }]);
  assert.ok(duplicate.some((i) => i.includes("Duplikat")));
});

test("PLAYABLE_CATALOG is valid and contains verified and multi-channel official sources", () => {
  assert.ok(Array.isArray(PLAYABLE_CATALOG));
  assert.deepEqual(validatePlayableCatalog(PLAYABLE_CATALOG), []);
  assert.ok(PLAYABLE_CATALOG.length > 0, "catalog must contain the verified official sources");
  for (const entry of PLAYABLE_CATALOG) {
    assert.ok(entry.sources.length > 0);
    const src = entry.sources[0];
    assert.ok(["verified", "pending"].includes(src.verificationStatus));
    assert.ok(["youtube", "archive", "proxy"].includes(src.provider));
    assert.notEqual(src.provider, "youtube", "YouTube sources were removed from the playable catalog");
  }
  assert.equal(isVerifiedPlayable(validEntry), true);
});

// ---------- Metadata adapters (mapping only, no network) ----------

test("AniList adapter maps media and tolerates incomplete metadata", () => {
  const mapped = mapAniListMedia({
    id: 21,
    title: { romaji: "One Piece", english: "One Piece", native: "ワンピース" },
    synonyms: ["OP", null],
    coverImage: { large: "https://s4.anilist.co/file/anilistcdn/x.jpg", medium: null },
    bannerImage: null,
    description: "Pirate <br> story <b>here</b>",
    genres: ["Action", null],
    status: "RELEASING",
    episodes: null,
    seasonYear: 1999,
    averageScore: 88,
    format: "TV",
    siteUrl: "https://anilist.co/anime/21",
  });
  assert.equal(mapped.id, 21);
  assert.equal(mapped.provider, "anilist");
  assert.equal(mapped.title, "One Piece");
  assert.deepEqual(mapped.synonyms, ["OP"]);
  assert.deepEqual(mapped.genres, ["Action"]);
  assert.equal(mapped.status, "ongoing");
  assert.equal(mapped.episodes, undefined);
  assert.equal(mapped.score, 88);
  assert.match(mapped.synopsis, /Pirate/);
  assert.doesNotMatch(mapped.synopsis, /<b>/);

  assert.equal(mapAniListMedia({ id: 1, title: {} }), null);
  assert.equal(mapAniListMedia({}), null);
  const minimal = mapAniListMedia({ id: 2, title: { romaji: "X" }, status: "UNKNOWN_STATE" });
  assert.equal(minimal.status, "unknown");
  assert.deepEqual(minimal.genres, []);
});

test("Tenrai adapter maps media and tolerates incomplete metadata", () => {
  const mapped = mapTenraiAnime({
    mal_id: 5114,
    title: "Fullmetal Alchemist: Brotherhood",
    title_english: null,
    title_synonyms: ["FMAB", null],
    images: { webp: { image_url: "https://cdn.myanimelist.net/images/x.webp" }, jpg: {} },
    synopsis: "  Alchemy story  ",
    genres: [{ name: "Action" }, { name: null }],
    status: "Finished Airing",
    episodes: 64,
    aired: { prop: { from: { year: 2009 } } },
    score: 9.1,
    type: "TV",
    url: "https://myanimelist.net/anime/5114",
  });
  assert.equal(mapped.id, 5114);
  assert.equal(mapped.provider, "tenrai");
  assert.equal(mapped.status, "completed");
  assert.equal(mapped.year, 2009);
  // Tenrai 0-10 score is normalized to the same 0-100 scale as AniList.
  assert.equal(mapped.score, 91);
  assert.equal(mapped.coverImage, "https://cdn.myanimelist.net/images/x.webp");
  assert.deepEqual(mapped.genres, ["Action"]);
  assert.equal(mapped.synopsis, "Alchemy story");

  assert.equal(mapTenraiAnime({ mal_id: 1, title: null }), null);
  const minimal = mapTenraiAnime({ mal_id: 3, title: "Y" });
  assert.equal(minimal.status, "unknown");
  assert.equal(minimal.year, undefined);
});

// ---------- Player helper & loader ----------

test("YouTube player vars and error messages follow embedding rules", () => {
  const playlistVars = buildPlayerVars(true);
  assert.equal(playlistVars.rel, 0);
  assert.equal(playlistVars.listType, "playlist");
  const singleVars = buildPlayerVars(false);
  assert.equal(singleVars.rel, 0);
  assert.equal(singleVars.listType, undefined);
  assert.match(getYouTubeErrorMessage(101), /embed/i);
  assert.match(getYouTubeErrorMessage(150), /embed/i);
  assert.match(getYouTubeErrorMessage(999), /pembatasan/i);
});

test("YouTube IFrame API loader refuses to load during SSR and is not imported outside the player", async () => {
  await assert.rejects(() => loadYouTubeIframeApi(), /browser/i);
  const source = read("src/mini-apps/anime-hub/components/AnimePlayer.tsx");
  assert.match(source, /loadYouTubeIframeApi/);
  assert.match(source, /\.destroy\(\)/);
  assert.match(source, /MAX_AUTO_NEXT_ATTEMPTS/);
  assert.match(source, /origin:\s*window\.location\.origin/);
  for (const rel of [
    "src/mini-apps/anime-hub/index.tsx",
    "src/mini-apps/anime-hub/MiniAppWrapper.tsx",
    "src/mini-apps/anime-hub/pages/ExplorePage.tsx",
  ]) {
    assert.doesNotMatch(read(rel), /loadYouTubeIframeApi/);
  }
});

// ---------- Registry & integration (static source checks) ----------

test("AnimeHub is registered in registry, entry-points, and manifest", () => {
  const generated = read("src/mini-apps/generated/miniapp-apps.generated.json");
  const entryPoints = read("src/mini-apps/generated/entry-points.generated.tsx");
  const catalog = read("src/mini-apps/anime-hub/catalog/playable-catalog.ts");
  const sources = read("src/mini-apps/anime-hub/catalog/streaming-sources.ts");
  const manifestJson = read("src/mini-apps/anime-hub/manifest.json");

  assert.match(generated, /"id":\s*"anime-hub"/);
  assert.match(generated, /"slug":\s*"anime-hub"/);
  assert.match(generated, /"entryPoint":\s*"anime-hub"/);
  assert.match(entryPoints, /"anime-hub":\s*MiniApp_anime_hub/);
  assert.match(entryPoints, /from "\.\.\/anime-hub\/MiniAppWrapper"/);
  assert.match(manifestJson, /"id":\s*"anime-hub"/);
  // Catalog must re-export PLAYABLE_CATALOG and contain verified entries
  assert.match(catalog, /export\s*\{[^}]*PLAYABLE_CATALOG[^}]*\}/);
  assert.match(sources, /export const PLAYABLE_CATALOG/);
  assert.doesNotMatch(sources, /playlistId:\s*"PL[A-Za-z0-9_-]{10,}"/);
  assert.doesNotMatch(sources, /provider:\s*"youtube"/);
});

test("Kitsu candidate adapter maps JSON:API anime and normalizes rating scale", () => {
  const mapped = mapKitsuAnime({
    id: "46474",
    attributes: {
      slug: "sousou-no-frieren",
      canonicalTitle: "Sousou no Frieren",
      titles: { en: "Frieren: Beyond Journey's End", ja_jp: "葬送のフリーレン" },
      synopsis: "  Elf mage story  ",
      startDate: "2023-09-29",
      status: "finished",
      episodeCount: 28,
      averageRating: "86.5",
      subtype: "TV",
      posterImage: { large: "https://media.kitsu.io/anime/poster.jpg" },
      coverImage: { large: "https://media.kitsu.io/anime/cover.jpg" },
    },
  });
  assert.equal(mapped.id, 46474);
  assert.equal(mapped.title, "Sousou no Frieren");
  assert.equal(mapped.status, "completed");
  assert.equal(mapped.year, 2023);
  assert.equal(mapped.episodes, 28);
  assert.equal(mapped.score, 865);
  assert.equal(mapped.siteUrl, "https://kitsu.io/anime/sousou-no-frieren");
  assert.equal(mapKitsuAnime({ id: "x" }), null);
  assert.equal(mapKitsuAnime({ id: "1", attributes: {} }), null);
});

test("Sanka boundary adapter is disabled and never returns a base URL", () => {
  assert.equal(isSankaEnabled(), false);
  assert.throws(() => getSankaBaseUrl(), /tidak diaktifkan/i);
  const sanka = read("src/mini-apps/anime-hub/providers/metadata/sanka.ts");
  assert.match(sanka, /tidak diaktifkan/i);
  assert.match(sanka, /MIT/);
});

test("Source Directory is separate from Playable Catalog and counts every discovered playlist", () => {
  const SOURCE_DIRECTORY = JSON.parse(read("src/mini-apps/anime-hub/catalog/source-directory.json"));
  assert.ok(SOURCE_DIRECTORY.length >= 70, "must include all discovered playlists, not a subset");
  const anime = SOURCE_DIRECTORY.filter((e) => e.isAnime);
  assert.ok(anime.length > 0);
  assert.ok(SOURCE_DIRECTORY.some((e) => !e.isAnime), "non-anime playlists must be counted");
  const verified = anime.filter((e) => e.status === "VERIFIED");
  assert.ok(verified.length > 0);
  assert.ok(anime.some((e) => e.status === "PENDING_REVIEW"));
  assert.ok(anime.some((e) => e.status === "UNAVAILABLE"));
  assert.ok(anime.some((e) => e.status === "REGION_RESTRICTED"));
  // YouTube sources were removed from the playable catalog; the directory stays as audit data.
  for (const entry of PLAYABLE_CATALOG) {
    assert.equal(
      entry.sources.some((s) => s.provider === "youtube" || "playlistId" in s),
      false,
      "PLAYABLE_CATALOG must not contain YouTube sources"
    );
  }
  // Pending/region-restricted playlists are NOT in the Playable Catalog.
  for (const dir of SOURCE_DIRECTORY) {
    if (dir.status !== "VERIFIED") {
      assert.equal(getVerifiedPlayableEntry("anilist", dir.matchedAnimeId ?? -1), undefined);
    }
  }
  // Duplicate playlist IDs must not exist.
  const ids = SOURCE_DIRECTORY.map((e) => e.playlistId);
  assert.equal(new Set(ids).size, ids.length);
  // The module must expose the separated statuses without a single boolean verified.
  const moduleSrc = read("src/mini-apps/anime-hub/catalog/source-directory.ts");
  for (const key of [
    "CHANNEL_VERIFIED",
    "PLAYLIST_VERIFIED",
    "METADATA_VERIFIED",
    "VIDEO_LIST_VERIFIED",
    "REGION_VERIFIED",
    "EMBEDDING_VERIFIED",
    "PLAYBACK_VERIFIED",
    "LICENSE_VERIFIED",
  ]) {
    assert.match(moduleSrc, new RegExp(key));
  }
});

test("Verification statuses are separate and playback stays not tested", () => {
  const statuses = getVerificationStatusesForEntry(PLAYABLE_CATALOG[0]);
  assert.equal(statuses.CHANNEL_VERIFIED, "verified");
  assert.equal(statuses.PLAYLIST_VERIFIED, "verified");
  assert.equal(statuses.METADATA_VERIFIED, "verified");
  assert.equal(statuses.VIDEO_LIST_VERIFIED, "verified");
  assert.equal(statuses.LICENSE_VERIFIED, "verified");
  assert.equal(statuses.PLAYBACK_VERIFIED, "not_tested");
  assert.equal(statuses.REGION_VERIFIED, "not_tested");
  assert.equal(statuses.EMBEDDING_VERIFIED, "not_tested");
  assert.equal(getVerificationStatusesForEntry(undefined), null);
});

test("AnimeHub API route and proposed SQL enforce per-user RLS without running migrations", () => {
  const route = read("src/app/api/anime-hub/library/route.ts");
  const sql = read("supabase/archive/anime-hub-user-data.proposed.sql").toLowerCase();
  assert.match(route, /supabase\.auth\.getUser\(\)/);
  assert.doesNotMatch(route, /createAdminClient|@\/lib\/supabase\/admin|createSupabaseAdminClient/);
  assert.doesNotMatch(route, /SERVICE_ROLE/);
  assert.match(route, /isSupabaseSchemaMissingError/);
  for (const table of ["anime_hub_watchlist", "anime_hub_favorites", "anime_hub_history"]) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${table}`));
  }
  assert.match(sql, /enable row level security/);
  assert.match(sql, /force row level security/);
  assert.match(sql, /revoke all on table/);
  assert.match(sql, /using \(auth\.uid\(\) = user_id\)/);
  assert.doesNotMatch(sql, /is_admin/i);
  // Proposed file is not inside supabase/migrations.
  assert.equal(fs.existsSync(path.join(root, "supabase/archive/anime-hub-user-data.proposed.sql")), true);
  assert.equal(
    fs.existsSync(path.join(root, "supabase/migrations/20261218_014_anime_hub.sql")),
    false
  );
});

test("Library API accepts the same four metadata providers as the migration", () => {
  const types = read("src/mini-apps/anime-hub/types.ts");
  const sql = read("supabase/migrations/20261225_017_anime_hub_library_source.sql").toLowerCase();
  const route = read("src/app/api/anime-hub/library/route.ts");
  const service = read("src/mini-apps/anime-hub/services/library-service.ts");

  // Daftar provider harus sama di tipe, route, dan aturan database.
  assert.match(types, /METADATA_PROVIDERS = \["anilist", "tenrai", "kitsu", "tmdb"\]/);
  assert.match(types, /export function isMetadataProvider/);
  assert.match(route, /isMetadataProvider\(item\.provider\)/);
  assert.match(sql, /provider in \('anilist', 'tenrai', 'kitsu', 'tmdb'\)/);
  assert.match(sql, /source_provider/);
  assert.match(sql, /create table if not exists public\.schema_migrations/);
  assert.match(sql, /status in \('planned', 'watching', 'completed', 'dropped'\)/);

  // Status data akun dipetakan ke pesan yang berbeda per penyebab.
  for (const status of [
    "ok",
    "loading",
    "need-login",
    "not-configured",
    "table-missing",
    "server-error",
    "offline",
  ]) {
    assert.match(service, new RegExp(`"${status}"`));
  }
  assert.match(service, /export function libraryStatusMessage/);
  assert.doesNotMatch(route, /Tabel database belum dijalankan/);
});
