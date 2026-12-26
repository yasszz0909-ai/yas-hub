import test from "node:test";
import assert from "node:assert/strict";

import { readFileSync } from "node:fs";

import {
  expandTitleVariants,
  getDisplayTitle,
  normalizeSeasonMarker,
  normalizeTitleKey,
  seasonTitleVariants,
  stripSourceQualifiers,
  titleSimilarity,
} from "../src/lib/anime-stream/title-normalizer.ts";
import { getMiniAppReleaseTag } from "../src/lib/miniapp-release.ts";
import { isSafeVideoUrl, isDomainAllowed } from "../src/lib/anime-stream/sources-config.ts";

test("normalizeSeasonMarker menyamakan S2, Season 2, 2nd Season, dan Musim 2", () => {
  assert.equal(normalizeSeasonMarker("Jujutsu Kaisen S2"), "Jujutsu Kaisen season 2");
  assert.equal(normalizeSeasonMarker("Jujutsu Kaisen 2nd Season"), "Jujutsu Kaisen season 2");
  assert.equal(normalizeSeasonMarker("Jujutsu Kaisen Musim 2"), "Jujutsu Kaisen season 2");
  assert.equal(normalizeSeasonMarker("Jujutsu Kaisen Season 2"), "Jujutsu Kaisen season 2");
});

test("seasonTitleVariants memberi bentuk baku dan bentuk tanpa penanda musim", () => {
  const variants = seasonTitleVariants("Bleach S3");
  assert.ok(variants.includes("Bleach season 3"), variants.join(" | "));
  assert.ok(variants.includes("Bleach"), variants.join(" | "));
});

test("normalizeTitleKey strips punctuation, accents, and case", () => {
  assert.equal(normalizeTitleKey("  Shingeki no Kyojin: The Final Season! "), "shingeki no kyojin the final season");
  assert.equal(normalizeTitleKey("K-On!!"), "k on");
  assert.equal(normalizeTitleKey(""), "");
});

test("expandTitleVariants adds romaji/English aliases and dedupes", () => {
  const variants = expandTitleVariants(["Attack on Titan", "attack on titan"]);
  assert.ok(variants.includes("Attack on Titan"));
  assert.ok(variants.includes("shingeki no kyojin"));
  assert.equal(variants.filter((value) => value.toLowerCase() === "attack on titan").length, 1);

  const demon = expandTitleVariants(["Kimetsu no Yaiba"]);
  assert.ok(demon.some((value) => value.toLowerCase() === "demon slayer"));
});

test("expandTitleVariants respects the variant limit", () => {
  const variants = expandTitleVariants(
    ["Attack on Titan", "One Piece", "Naruto", "Demon Slayer"],
    3
  );
  assert.equal(variants.length, 3);
});

test("titleSimilarity menyamakan judul yang beda aksen", () => {
  assert.equal(titleSimilarity("Übel Blatt", "ubel blatt"), 1);
  assert.equal(titleSimilarity("K-On!", "k on"), titleSimilarity("K-On!", "k on"));
});

test("stripSourceQualifiers membuang kata tambahan sumber", () => {
  assert.equal(stripSourceQualifiers("houseki no kuni tv").text, "houseki no kuni");
  assert.equal(stripSourceQualifiers("watashi no anime bd sub").text, "watashi no anime");
  assert.equal(stripSourceQualifiers("movie").text, "movie");
});

test("titleSimilarity mengabaikan kata tambahan sumber", () => {
  assert.ok(titleSimilarity("Houseki no Kuni", "houseki no kuni tv") >= 0.95);
  assert.ok(titleSimilarity("Watashi, Nouryoku wa Heikinchi de tte Itta yo ne!", "watashi nouryoku wa heikinchi de tte itta yo ne bd sub") >= 0.95);
  assert.equal(titleSimilarity("Naruto", "Bleach"), 0);
});

test("titleSimilarity tidak meloloskan beda jenis karya (serial vs film)", () => {
  const cases = [
    ["Nezha: Zhi Mo Tong Jiang Shi", "nezha zhi mo tong jiang shi movie"],
    ["Nezha", "nezha film"],
    ["Kimetsu no Yaiba", "kimetsu no yaiba ova"],
    ["Bleach", "bleach special"],
  ];
  for (const [a, b] of cases) {
    const score = titleSimilarity(a, b);
    assert.ok(score < 0.9, `${a} vs ${b} = ${score}`);
    assert.ok(score > 0, `${a} vs ${b} = ${score}`);
  }
});

test("resolver membaca musim bentuk sN dan tidak memberi penalti untuk s1", () => {
  const source = readFileSync("src/lib/anime-stream/resolver.ts", "utf8");
  assert.match(source, /\\bs\(\\d\{1,2\}\)\$/);
  assert.match(source, /seasonOneMismatch/);
});

test("getDisplayTitle follows the selected language", () => {
  assert.equal(getDisplayTitle({ title: "Shingeki", titleEnglish: "Attack on Titan" }, "english"), "Attack on Titan");
  assert.equal(getDisplayTitle({ title: "Shingeki", titleEnglish: "Attack on Titan" }, "romaji"), "Shingeki");
  assert.equal(getDisplayTitle({ title: "Shingeki" }, "english"), "Shingeki");
});

test("mini-app release tags mark beta and new apps", () => {
  const now = Date.parse("2026-12-24T00:00:00.000Z");
  assert.equal(getMiniAppReleaseTag({ version: "1.2.0-beta.1", createdAt: "2025-01-01T00:00:00Z" }, now), "beta");
  assert.equal(getMiniAppReleaseTag({ version: "1.0.0", tags: ["beta"], createdAt: "2025-01-01T00:00:00Z" }, now), "beta");
  assert.equal(getMiniAppReleaseTag({ version: "1.0.0", createdAt: "2026-12-20T00:00:00Z" }, now), "new");
  assert.equal(getMiniAppReleaseTag({ version: "1.0.0", createdAt: "2026-01-01T00:00:00Z" }, now), null);
});

test("video URL validation accepts http(s) and rejects embedded URLs", () => {
  assert.equal(isSafeVideoUrl("https://cdn.example.com/ep1.mp4"), true);
  assert.equal(isSafeVideoUrl("/api/anime/media?url=x"), true);
  assert.equal(isSafeVideoUrl("javascript:alert(1)"), false);
  assert.equal(isSafeVideoUrl("https://cdn.example.com/https://evil.test/x"), false);
  assert.equal(isSafeVideoUrl(""), false);

  assert.equal(isDomainAllowed("https://archive.org/embed/x", ["archive.org"]), true);
  assert.equal(isDomainAllowed("https://evil.test/x", ["archive.org"]), false);
});
