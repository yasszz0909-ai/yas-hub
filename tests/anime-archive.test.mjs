import test from "node:test";
import assert from "node:assert/strict";

import {
  buildArchiveDownloadUrl,
  buildArchiveSearchQuery,
  episodeNumberFromArchiveTitle,
  findArchiveSubtitles,
  groupArchiveDocs,
  pickArchiveVideoFiles,
  qualityFromArchiveName,
  seriesTitleFromArchiveTitle,
} from "../src/lib/anime-stream/archive-parse.ts";

test("archive title parsing removes episode and release markers", () => {
  assert.equal(seriesTitleFromArchiveTitle("Cowboy Bebop Episode 8"), "Cowboy Bebop");
  assert.equal(seriesTitleFromArchiveTitle("Cowboy Bebop Ep. 3 1080p"), "Cowboy Bebop");
  assert.equal(
    seriesTitleFromArchiveTitle("Mobile Suit Gundam Wing S 01 E 32 The God Of Death 1080p"),
    "Mobile Suit Gundam Wing"
  );
  assert.equal(seriesTitleFromArchiveTitle("Cowboy Bebop - 05"), "Cowboy Bebop");
  // Angka di dalam judul tidak dibuang tanpa pemisah.
  assert.equal(seriesTitleFromArchiveTitle("Mobile Suit Gundam 0083"), "Mobile Suit Gundam 0083");
  // Tahun rilis dan kata rilis di akhir dibuang agar cocok dengan judul AniList.
  assert.equal(seriesTitleFromArchiveTitle("Astro Boy 2003 Ep 4 Atlas"), "Astro Boy");
  assert.equal(seriesTitleFromArchiveTitle("Cowboy Bebop Movie BD Latino"), "Cowboy Bebop Movie");
  assert.equal(
    seriesTitleFromArchiveTitle("Sailor Moon R Ep67 Dino Dilemma"),
    "Sailor Moon R"
  );
});

test("archive episode numbers come from titles and file names", () => {
  assert.equal(episodeNumberFromArchiveTitle("Cowboy Bebop Episode 8"), 8);
  assert.equal(episodeNumberFromArchiveTitle("Cowboy Bebop Ep. 12"), 12);
  assert.equal(episodeNumberFromArchiveTitle("Mobile Suit Gundam S 01 E 32 The God"), 32);
  assert.equal(episodeNumberFromArchiveTitle("Show - 05"), 5);
  assert.equal(episodeNumberFromArchiveTitle("Astro Boy 2003"), undefined);
  assert.equal(episodeNumberFromArchiveTitle("Show 1080p"), undefined);
});

test("archive video files are filtered and mp4 comes first", () => {
  const files = [
    { name: "Show.ogv", format: "Ogg Video", size: "900" },
    { name: "Show.mp4", format: "h.264", size: "700" },
    { name: "Show_thumb.jpg", format: "JPEG Thumb" },
    { name: "Show.txt", format: "Text" },
    { name: "Show_meta.xml", format: "Metadata" },
  ];
  // Format ganda untuk video yang sama didedupe; mp4 dipilih lebih dulu.
  const videos = pickArchiveVideoFiles(files);
  assert.deepEqual(videos.map((file) => file.name), ["Show.mp4"]);
});

test("archive download URL encodes identifier and file name", () => {
  assert.equal(
    buildArchiveDownloadUrl("https://archive.org/", "cowboy-bebop-movie_202609", "COWBOY_BEBOP_MOVIE.mp4"),
    "https://archive.org/download/cowboy-bebop-movie_202609/COWBOY_BEBOP_MOVIE.mp4"
  );
  assert.match(
    buildArchiveDownloadUrl("https://archive.org", "id1", "folder/My File #1.mp4"),
    /My%20File%20%231\.mp4$/
  );
});

test("archive search query is quoted and limited to movies", () => {
  assert.equal(
    buildArchiveSearchQuery('Cowboy "Bebop"'),
    'title:("Cowboy Bebop") AND mediatype:movies'
  );
});

test("archive docs are grouped into one series", () => {
  const groups = groupArchiveDocs([
    { identifier: "a", title: "Cowboy Bebop Episode 8" },
    { identifier: "b", title: "Cowboy Bebop Episode 4" },
    { identifier: "c", title: "Cowboy Bebop Movie" },
    { identifier: "d", title: "" },
  ]);
  const series = groups.find((group) => group.title === "Cowboy Bebop");
  assert.ok(series);
  assert.deepEqual(
    series.items.map((item) => item.episode),
    [8, 4]
  );
});

test("archive subtitles match the video name", () => {
  const files = [
    { name: "Show 01.mp4" },
    { name: "Show 01.vtt" },
    { name: "Other 01.vtt" },
  ];
  const subs = findArchiveSubtitles(files, "Show 01.mp4");
  assert.deepEqual(subs.map((file) => file.name), ["Show 01.vtt"]);
});

test("archive quality comes from the file name", () => {
  assert.equal(qualityFromArchiveName("Show 01 1080p.mp4"), "1080p");
  assert.equal(qualityFromArchiveName("Show 01.mp4"), undefined);
});
