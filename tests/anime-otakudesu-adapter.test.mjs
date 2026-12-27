import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("parser pencarian Otakudesu membersihkan akhiran dan membawa metadata keamanan", async () => {
  const adapter = await import("../src/lib/anime/otakudesu-adapter.ts");
  const items = adapter.parseOtakudesuSearchResults({
    success: true,
    data: [
      {
        title: "Jujutsu Kaisen Season 3 Subtitle Indonesia",
        slug: "jjk-s3-sub-indo",
        genres: ["Action", "Horror"],
        rating: "8.2",
      },
      {
        title: "Contoh Tanpa Genre Sub Indo",
        slug: "contoh-sub-indo",
      },
      { title: "Tanpa Slug" },
    ],
  });

  assert.deepEqual(items, [
    {
      title: "Jujutsu Kaisen Season 3",
      slug: "jjk-s3-sub-indo",
      genres: ["Action", "Horror"],
      rating: "8.2",
    },
    { title: "Contoh Tanpa Genre", slug: "contoh-sub-indo", genres: [] },
  ]);
});

test("parser detail Otakudesu membaca episode dan memilih nomor", async () => {
  const adapter = await import("../src/lib/anime/otakudesu-adapter.ts");
  const detail = adapter.parseOtakudesuDetail({
    data: {
      title: "Jujutsu Kaisen Season 3",
      genres: ["Action"],
      episodeList: [
        {
          episodeNumber: 2,
          title: "Episode 2 Subtitle Indonesia",
          slug: "jjk-s3-episode-2-sub-indo",
        },
        {
          episodeNumber: 1,
          title: "Episode 1 Subtitle Indonesia",
          slug: "jjk-s3-episode-1-sub-indo",
        },
      ],
    },
  });

  assert.equal(detail.title, "Jujutsu Kaisen Season 3");
  assert.deepEqual(detail.genres, ["Action"]);
  assert.equal(detail.episodes.length, 2);
  assert.equal(adapter.selectOtakudesuEpisode(detail.episodes, 1)?.slug, "jjk-s3-episode-1-sub-indo");
  assert.equal(adapter.selectOtakudesuEpisode(detail.episodes, 0)?.slug, "jjk-s3-episode-2-sub-indo");
  assert.equal(adapter.selectOtakudesuEpisode(detail.episodes, 99), null);
});

test("parser stream Otakudesu memilih iframe terbaik dan menolak URL non-http", async () => {
  const adapter = await import("../src/lib/anime/otakudesu-adapter.ts");
  const url = adapter.extractOtakudesuStreamingUrl({
    data: {
      streamingUrls: [
        { quality: "360p", server: "a", type: "iframe", url: "https://player.example/360" },
        { quality: "720p", server: "b", type: "iframe", url: "https://player.example/720" },
        { quality: "1080p", server: "c", type: "m3u8", url: "https://player.example/1080.m3u8" },
        { quality: "1080p", server: "d", type: "iframe", url: "javascript:alert(1)" },
      ],
    },
  });

  assert.equal(url, "https://player.example/720");
  assert.equal(
    adapter.extractOtakudesuStreamingUrl({
      data: { streamingUrls: [{ type: "iframe", url: "javascript:alert(1)" }] },
    }),
    null
  );
  assert.equal(adapter.extractOtakudesuStreamingUrl({ data: { streamingUrls: [] } }), null);
});

test("Otakudesu terpasang sebagai adapter cadangan, bukan sumber utama", () => {
  const streaming = read("src/lib/anime/streaming-sources.config.ts");
  const sources = read("src/lib/anime/sources.config.ts");
  const failover = read("src/lib/anime/failover.ts");

  assert.match(streaming, /otakudesu:\s*"https:\/\/otakudesu-api\.vercel\.app"/);
  assert.match(sources, /id:\s*'otakudesu'/);
  assert.match(sources, /adapter:\s*'otakudesu'/);
  assert.match(sources, /searchEndpoint:\s*'\/api\/anime\/search\?q=:query'/);
  assert.match(sources, /isUnofficial:\s*true/);
  assert.match(failover, /parseOtakudesuSearchResults/);
  assert.match(failover, /getOtakudesuEpisodeFromSource/);
  assert.match(failover, /isAdultOrExplicitContent/);
});
