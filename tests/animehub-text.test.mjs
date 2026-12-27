import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizeSourceStatus,
  parseEpisodeKind,
  parseEpisodeNumber,
  parseIndonesianDate,
  parseTotalEpisodes,
  parseYear,
  qualityRank,
  slugFromUrl,
  stripSubtitleSuffix,
} from "../src/lib/animehub/text.ts";

test("slug diambil dari URL episode sumber", () => {
  assert.equal(
    slugFromUrl("https://otakudesu.host/anime/yozakura-daisakusen-s2p2-sub-indo/"),
    "yozakura-daisakusen-s2p2-sub-indo"
  );
});

test("sufiks Subtitle Indonesia dibersihkan dari judul", () => {
  assert.equal(
    stripSubtitleSuffix("Yozakura-san Chi no Daisakusen Season 2 Part 2 Subtitle Indonesia"),
    "Yozakura-san Chi no Daisakusen Season 2 Part 2"
  );
});

test("status sumber dinormalisasi", () => {
  assert.equal(normalizeSourceStatus("Ongoing", "COMPLETED"), "ONGOING");
  assert.equal(normalizeSourceStatus("Completed", "ONGOING"), "COMPLETED");
  assert.equal(normalizeSourceStatus("Tamat", "ONGOING"), "COMPLETED");
  assert.equal(normalizeSourceStatus("Unknown", "ONGOING"), "ONGOING");
});

test("nomor episode dibaca dari judul dan URL", () => {
  assert.equal(parseEpisodeNumber("Judul Episode 12 (End) Subtitle Indonesia"), 12);
  assert.equal(
    parseEpisodeNumber("Judul", "https://otakudesu.host/episode/judul-episode-7-sub-indo/"),
    7
  );
  assert.equal(parseEpisodeNumber("Tanpa nomor", "https://otakudesu.host/episode/x/"), null);
});

test("special dikenali", () => {
  assert.equal(parseEpisodeKind("Judul Special 1"), "special");
  assert.equal(parseEpisodeKind("Judul Episode 12"), "regular");
});

test("total episode dan tahun dibaca tanpa mengarang", () => {
  assert.equal(parseTotalEpisodes("Unknown"), null);
  assert.equal(parseTotalEpisodes("24 Episode"), 24);
  assert.equal(parseYear("Okt 11, 2026"), 2026);
  assert.equal(parseYear(""), null);
});

test("tanggal Indonesia diubah ke ISO", () => {
  assert.equal(parseIndonesianDate("27 Desember,2026"), "2026-12-27");
  assert.equal(parseIndonesianDate("Okt 11, 2026"), "2026-10-11");
  assert.equal(parseIndonesianDate("bukan tanggal"), null);
});

test("peringkat kualitas tidak mengarang kualitas", () => {
  assert.equal(qualityRank("720p"), 720);
  assert.equal(qualityRank("480p"), 480);
  assert.equal(qualityRank("default"), 0);
});
