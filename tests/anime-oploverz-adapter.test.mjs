import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("parser pencarian Oploverz membaca judul dan slug", async () => {
  const adapter = await import("../src/lib/anime/oploverz-adapter.ts");
  const items = adapter.parseOploverzSearchResults({
    data: {
      animeList: [
        {
          title: "Naruto Kecil Movie 3: Guardians of the Crescent Moon Kingdom",
          slug: "naruto-kecil-movie-3-guardians-of-the-crescent-moon-kingdom",
        },
        {
          title: "Judul Dari Href",
          href: "https://oploverz.am/anime/judul-dari-href/",
        },
        { title: "Tanpa Slug" },
      ],
    },
  });

  assert.deepEqual(items, [
    {
      title: "Naruto Kecil Movie 3: Guardians of the Crescent Moon Kingdom",
      slug: "naruto-kecil-movie-3-guardians-of-the-crescent-moon-kingdom",
    },
    { title: "Judul Dari Href", slug: "judul-dari-href" },
  ]);
});

test("parser episode Oploverz membaca episodeList dan memilih nomor", async () => {
  const adapter = await import("../src/lib/anime/oploverz-adapter.ts");
  const episodes = adapter.parseOploverzEpisodes({
    data: {
      details: {
        episodeList: [
          {
            episode: "01",
            title: "Contoh Episode 01 Subtitle Indonesia",
            href: "https://oploverz.am/contoh-episode-01-subtitle-indonesia/",
          },
          {
            title: "Contoh Episode 02 Subtitle Indonesia",
            href: "https://oploverz.am/contoh-episode-02-subtitle-indonesia/",
          },
        ],
      },
    },
  });

  assert.equal(episodes.length, 2);
  assert.equal(episodes[0].slug, "contoh-episode-01-subtitle-indonesia");
  assert.equal(episodes[1].episodeNumber, 2);
  assert.equal(adapter.selectOploverzEpisode(episodes, 2)?.slug, "contoh-episode-02-subtitle-indonesia");
  assert.equal(adapter.selectOploverzEpisode(episodes, 0)?.slug, "contoh-episode-01-subtitle-indonesia");
  assert.equal(adapter.selectOploverzEpisode(episodes, 99), null);
});

test("parser episode mengambil streamingUrl hanya dengan protokol http(s)", async () => {
  const adapter = await import("../src/lib/anime/oploverz-adapter.ts");

  assert.equal(
    adapter.extractOploverzStreamingUrl({
      data: { details: { streamingUrl: "https://filedon.co/embed/fxNuTvwm9n" } },
    }),
    "https://filedon.co/embed/fxNuTvwm9n"
  );
  assert.equal(
    adapter.extractOploverzStreamingUrl({
      data: { details: { streamingUrl: "javascript:alert(1)" } },
    }),
    null
  );
});

test("Oploverz terpasang sebagai adapter cadangan, bukan sumber utama", () => {
  const streaming = read("src/lib/anime/streaming-sources.config.ts");
  const sources = read("src/lib/anime/sources.config.ts");
  const failover = read("src/lib/anime/failover.ts");

  assert.match(streaming, /oploverz:\s*"https:\/\/wajik-anime-api-teal\.vercel\.app"/);
  assert.match(sources, /id:\s*'oploverz'/);
  assert.match(sources, /adapter:\s*'oploverz'/);
  assert.match(sources, /searchEndpoint:\s*'\/oploverz\/search\?q=:query'/);
  assert.match(sources, /isUnofficial:\s*true/);
  assert.match(failover, /parseOploverzSearchResults/);
  assert.match(failover, /getOploverzEpisodeFromSource/);
  assert.match(failover, /isAdultOrExplicitContent/);
});
