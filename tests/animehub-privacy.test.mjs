import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function read(relativePath) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

test("AnimeHub UI tidak menyebut nama atau URL sumber eksternal", () => {
  const ui = read("src/mini-apps/anime-hub/index.tsx");
  assert.doesNotMatch(ui, /otakudesu/i);
  // Tautan formulir lapor tautan mengarah ke repo sendiri; itu bukan sumber
  // video, jadi boleh. URL lain tetap dilarang.
  const withoutReportLink = ui.replace(
    /https:\/\/github\.com\/yasszz0909-ai\/AnimeData\/issues\/new/g,
    "",
  );
  assert.doesNotMatch(withoutReportLink, /https?:\/\//);
  assert.match(ui, /\/api\/animehub\/stream\//);
});

test("Rute pemutar publik hanya mengembalikan data internal", () => {
  const playRoute = read("src/app/api/animehub/play/[episodeId]/route.ts");
  const streamRoute = read("src/app/api/animehub/stream/[streamId]/route.ts");
  for (const route of [playRoute, streamRoute]) {
    assert.doesNotMatch(route, /otakudesu/i);
    assert.doesNotMatch(route, /https?:\/\//);
  }
});
