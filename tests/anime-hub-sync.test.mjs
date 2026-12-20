import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

import {
  readApiKey,
  isSyncConfigured,
  YouTubeApiError,
} from "../src/mini-apps/anime-hub/providers/streaming/youtube-data-api.ts";
import {
  looksLikeAnimePlaylist,
  classifyEntry,
  mergeDirectory,
} from "../src/mini-apps/anime-hub/catalog/catalog-sync.ts";
import { buildPlaylistVideos } from "../src/mini-apps/anime-hub/services/playlist-service.ts";
import { mapArchiveDoc } from "../src/mini-apps/anime-hub/providers/streaming/internet-archive.ts";

const existingEntry = JSON.parse(
  fs.readFileSync(
    path.join(root, "src/mini-apps/anime-hub/catalog/source-directory.json"),
    "utf8"
  )
)[0];

// ---------- YouTube Data API key handling ----------

test("YouTube API key is read only from server env and never fabricated", () => {
  assert.equal(readApiKey({}), null);
  assert.equal(readApiKey({ YOUTUBE_API_KEY: "" }), null);
  assert.equal(readApiKey({ YOUTUBE_API_KEY: "short" }), null);
  assert.equal(
    readApiKey({ YOUTUBE_API_KEY: "AIzaSyValidKeyForTesting12345" }),
    "AIzaSyValidKeyForTesting12345"
  );
  assert.equal(readApiKey({ YOUTUBE_DATA_API_KEY: "AIzaSyValidKeyForTesting12345" }), "AIzaSyValidKeyForTesting12345");
  assert.equal(isSyncConfigured({}), false);
  assert.equal(isSyncConfigured({ YOUTUBE_API_KEY: "AIzaSyValidKeyForTesting12345" }), true);
  assert.equal(new YouTubeApiError("x", 403).status, 403);
});

// ---------- Playlist classification ----------

test("Anime playlist classification uses title heuristics without fabricating", () => {
  assert.equal(looksLikeAnimePlaylist("One Piece [Takarir Indonesia]"), true);
  assert.equal(looksLikeAnimePlaylist("Overlord II - Subtitle Indonesia"), true);
  assert.equal(looksLikeAnimePlaylist("Anime Opening Full"), false);
  assert.equal(looksLikeAnimePlaylist("Game Trailer 2026"), false);
  assert.equal(looksLikeAnimePlaylist("Random Vlog"), false);

  assert.deepEqual(classifyEntry("One Piece [Takarir Indonesia]", []), {
    isAnime: true,
    status: "UNAVAILABLE",
  });
  assert.deepEqual(
    classifyEntry("One Piece [Takarir Indonesia]", [
      { videoId: "dQw4w9WgXcQ", title: "EP 1", position: 0, isAvailable: true },
    ]),
    { isAnime: true, status: "PENDING_REVIEW" }
  );
});

// ---------- Idempotent merge (no duplicates, no deletion on failure) ----------

test("mergeDirectory dedupes by playlist ID and preserves existing statuses", () => {
  const discovered = [
    { ...existingEntry, totalVideos: 99 },
    {
      ...existingEntry,
      playlistId: "PLbrandnewplaylist000001",
      playlistTitle: "New Anime [Takarir Indonesia]",
    },
  ];
  const result = mergeDirectory([existingEntry], discovered);
  assert.equal(result.directory.length, 2);
  assert.equal(result.newEntries, 1);
  assert.equal(result.updatedEntries, 1);
  const merged = result.directory.find((e) => e.playlistId === existingEntry.playlistId);
  assert.equal(merged.status, existingEntry.status);
  assert.equal(merged.totalVideos, 99);
});

test("mergeDirectory keeps existing directory unchanged when discovery is empty", () => {
  const result = mergeDirectory([existingEntry], []);
  assert.equal(result.directory.length, 1);
  assert.equal(result.newEntries, 0);
  assert.equal(result.updatedEntries, 0);
  assert.deepEqual(result.directory[0], existingEntry);
});

// ---------- Episode list without iframe ----------

test("buildPlaylistVideos falls back to audited count when player never loads", () => {
  const videos = buildPlaylistVideos({ knownCount: 5, playerVideoIds: [] });
  assert.equal(videos.length, 5);
  assert.equal(videos[0].label, "Video ke-1");
  assert.equal(videos[4].label, "Video ke-5");
  assert.equal(videos[0].videoId, null);
  assert.equal(videos[0].title, null);
  assert.equal(videos[0].source, "audit-count");
});

test("buildPlaylistVideos prefers player-captured video IDs and never invents titles", () => {
  const videos = buildPlaylistVideos({
    knownCount: 10,
    playerVideoIds: ["dQw4w9WgXcQ", "aaaaaaaaaaa"],
  });
  assert.equal(videos.length, 2);
  assert.equal(videos[0].videoId, "dQw4w9WgXcQ");
  assert.equal(videos[0].title, null);
  assert.equal(videos[0].label, "Video ke-1");
  assert.equal(videos[0].source, "player");
});

test("buildPlaylistVideos returns empty list when no data exists at all", () => {
  assert.deepEqual(buildPlaylistVideos({ knownCount: null, playerVideoIds: [] }), []);
});

// ---------- Internet Archive mapping ----------

test("Internet Archive adapter maps docs and marks license status honestly", () => {
  const cc = mapArchiveDoc({
    identifier: "some-anime-film",
    title: "Some Anime Film",
    description: "<b>Old</b> anime movie",
    year: "1987",
    creator: "Studio Example",
    licenseurl: "https://creativecommons.org/licenses/by/4.0/",
  });
  assert.equal(cc.identifier, "some-anime-film");
  assert.equal(cc.licenseStatus, "cc");
  assert.equal(cc.year, 1987);
  assert.equal(cc.embedUrl, "https://archive.org/embed/some-anime-film");
  assert.match(cc.description, /Old anime movie/);

  const unknownLicense = mapArchiveDoc({ identifier: "x", title: "X" });
  assert.equal(unknownLicense.licenseStatus, "unknown");

  assert.equal(mapArchiveDoc({ identifier: "y" }), null);
  assert.equal(mapArchiveDoc({ title: "no id" }), null);
});

// ---------- Source Directory integrity ----------

test("Source Directory remains intact and separated from playable catalog", () => {
  const directory = JSON.parse(
    fs.readFileSync(
      path.join(root, "src/mini-apps/anime-hub/catalog/source-directory.json"),
      "utf8"
    )
  );
  assert.ok(directory.length >= 75);
  const statuses = new Set(directory.map((e) => e.status));
  assert.ok(statuses.has("VERIFIED"));
  assert.ok(statuses.has("PENDING_REVIEW"));
});
