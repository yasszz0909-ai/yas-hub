import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizeSubtitles,
  normalizeSubtitleLanguage,
} from "../src/lib/anime-stream/subtitles.ts";

test("subtitle language is detected from code, label, or file name", () => {
  assert.equal(normalizeSubtitleLanguage("id"), "id");
  assert.equal(normalizeSubtitleLanguage("Indonesian"), "id");
  assert.equal(normalizeSubtitleLanguage("Bahasa Indonesia"), "id");
  assert.equal(normalizeSubtitleLanguage("English"), "en");
  assert.equal(normalizeSubtitleLanguage("Japanese"), "ja");
  assert.equal(normalizeSubtitleLanguage("unknown"), "en");
});

test("subtitle tracks are normalized, deduped, and sorted", () => {
  const result = normalizeSubtitles([
    { lang: "en", label: "English", url: "https://cdn.example/sub.en.vtt" },
    { lang: "id", label: "Indo", url: "https://cdn.example/sub.id.vtt" },
    { lang: "en", label: "English", url: "https://cdn.example/sub.en.vtt" },
    { lang: "en", label: "Broken", url: "   " },
  ]);
  assert.deepEqual(result, [
    { lang: "id", label: "Indonesia", url: "https://cdn.example/sub.id.vtt" },
    { lang: "en", label: "English", url: "https://cdn.example/sub.en.vtt" },
  ]);
});

test("subtitle language falls back to URL name and keeps relative proxy URLs", () => {
  const result = normalizeSubtitles([
    { lang: "en", label: "Track", url: "https://cdn.example/Show.Indonesia.srt" },
    { lang: "id", label: "Track", url: "/api/anime/sub?url=x" },
  ]);
  assert.equal(result[0].lang, "id");
  assert.equal(result[0].label, "Indonesia");
  assert.equal(result.length, 2);
});
