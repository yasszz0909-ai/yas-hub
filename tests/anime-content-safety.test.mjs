import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("filter menolak genre, rating, flag, dan judul dewasa", async () => {
  const safety = await import("../src/lib/anime/content-safety.ts");

  for (const genre of ["Hentai", "Ecchi", "Erotica", "Adult", "NSFW", "18+", "Bokep"]) {
    assert.equal(
      safety.isAdultOrExplicitContent({ title: "Judul biasa", genres: [genre] }),
      true,
      `${genre} harus diblokir`
    );
  }

  for (const rating of ["Rx - Hentai", "R+ - Mild Nudity", "R-18", "NSFW"]) {
    assert.equal(
      safety.isAdultOrExplicitContent({ title: "Judul biasa", rating }),
      true,
      `${rating} harus diblokir`
    );
  }

  assert.equal(safety.isAdultOrExplicitContent({ title: "Judul biasa", isAdult: true }), true);
  for (const title of ["Hentai Daisuki", "Bokep Anime", "Judul [18+]", "Judul Uncensored"]) {
    assert.equal(safety.isAdultOrExplicitContent({ title }), true, `${title} harus diblokir`);
  }
});

test("filter tidak memblokir anime biasa", async () => {
  const safety = await import("../src/lib/anime/content-safety.ts");

  assert.equal(
    safety.isAdultOrExplicitContent({
      title: "Naruto",
      genres: ["Action", "Adventure"],
      rating: "PG-13 - Teens 13 or older",
      isAdult: false,
    }),
    false
  );

  const safe = safety.filterSafeContent([
    { title: "Naruto", genres: ["Action"] },
    { title: "Judul dewasa", genres: ["Hentai"] },
    { title: "Judul ecchi", genres: ["Ecchi"] },
  ]);
  assert.deepEqual(
    safe.map((item) => item.title),
    ["Naruto"]
  );
});

test("filter terpasang di katalog, detail, jadwal, seed, dan pencarian", () => {
  const catalog = read("src/lib/anime/catalog.ts");
  const schedule = read("src/lib/anime/schedule.ts");
  const mappers = read("src/lib/anime/catalog-mappers.ts");
  const search = read("src/app/api/anime/search/route.ts");

  assert.match(catalog, /filterSafeContent/);
  assert.match(catalog, /isAdultOrExplicitContent/);
  assert.match(catalog, /isAdult: false/);
  assert.match(schedule, /isAdultOrExplicitContent/);
  assert.match(mappers, /isAdultOrExplicitContent/);
  assert.doesNotMatch(search, /searchAnimeFallback\(/);
  assert.match(search, /fallback:\s*null/);
});
