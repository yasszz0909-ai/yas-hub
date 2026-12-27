import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("parser pencarian AnimeSail membaca kartu seri dan mengabaikan sidebar", async () => {
  const adapter = await import("../src/lib/anime/animesail-adapter.ts");
  const html = `
    <div class="listupd">
      <article class="bsz"><div class="bsx">
        <a href="https://anisail.com/anime/blue-lock/"><div class="tt">
          <h2>Blue Lock &#8211; Season 2 Subtitle Indonesia</h2>
        </div></a>
      </div></article>
      <article class="bsz"><div class="bsx">
        <a href="https://anisail.com/anime/frieren/"><div class="tt">
          <h2>Sousou no Frieren&nbsp;Subtitle Indonesia</h2>
        </div></a>
      </div></article>
      <article class="bsz"><div class="bsx">
        <a href="https://anisail.com/anime/blue-lock/"><div class="tt">
          <h2>Blue Lock Subtitle Indonesia</h2>
        </div></a>
      </div></article>
      <article class="bsz"><div class="bsx">
        <a href="https://anisail.com/blue-lock-episode-2/">Episode</a>
      </div></article>
    </div>
    <div class="pagination"></div>
    <div id="sidebar">
      <a href="https://anisail.com/anime/sidebar-only/">Jangan ikut</a>
    </div>`;

  assert.deepEqual(adapter.parseAnimeSailSearchResults(html), [
    { title: "Blue Lock – Season 2", slug: "blue-lock" },
    { title: "Sousou no Frieren", slug: "frieren" },
  ]);
});

test("parser detail AnimeSail membaca genre dan daftar episode", async () => {
  const adapter = await import("../src/lib/anime/animesail-adapter.ts");
  const html = `
    <h1 class="entry-title">Blue Lock Season 2 Subtitle Indonesia</h1>
    <table><tr><th>Genre:</th><td>
      <a href="https://anisail.com/genres/sports/">Sports</a>,
      <a href="https://anisail.com/genres/shounen/">Shounen</a>
    </td></tr></table>
    <ul class="daftar">
      <li><a href="https://anisail.com/blue-lock-season-2-episode-12/">Blue Lock Season 2 Episode 12 Subtitle Indonesia</a></li>
      <li><a href="/blue-lock-season-2-episode-11/">Blue Lock Season 2 Episode 11 Subtitle Indonesia</a></li>
    </ul>`;

  const detail = adapter.parseAnimeSailDetail(html);
  assert.equal(detail.title, "Blue Lock Season 2");
  assert.deepEqual(detail.genres, ["Sports", "Shounen"]);
  assert.equal(detail.episodes.length, 2);
  assert.equal(detail.episodes[0].episodeNumber, 12);
  assert.equal(adapter.selectAnimeSailEpisode(detail.episodes, 11)?.url, "/blue-lock-season-2-episode-11/");
  assert.equal(adapter.selectAnimeSailEpisode(detail.episodes, 0)?.episodeNumber, 12);
  assert.equal(adapter.selectAnimeSailEpisode(detail.episodes, 99), null);
});

test("parser stream AnimeSail membuka wrapper framezilla ke host player terbaik", async () => {
  const adapter = await import("../src/lib/anime/animesail-adapter.ts");
  const frame = (playerPath) => {
    const bsrc = Buffer.from(playerPath, "utf8").toString("base64");
    return `<iframe src="https://v1.animesail.xyz/utils/player/framezilla/?bsrc=${bsrc}"></iframe>`;
  };
  const option = (label, playerPath) =>
    `<option data-em="${Buffer.from(frame(playerPath), "utf8").toString("base64")}">${label}</option>`;

  const html = [
    option("acefile 360p", "//acefile.co/player/360"),
    option("acefile 720p", "//acefile.co/player/720"),
    option("disk 1080p", "javascript:alert(1)"),
  ].join("");

  assert.equal(
    adapter.extractAnimeSailStreamingUrl(html),
    "https://acefile.co/player/720"
  );
  assert.equal(adapter.extractAnimeSailStreamingUrl('<p>Tidak ada mirror</p>'), null);
});

test("AnimeSail terpasang sebagai adapter cadangan sekunder", () => {
  const streaming = read("src/lib/anime/streaming-sources.config.ts");
  const sources = read("src/lib/anime/sources.config.ts");
  const failover = read("src/lib/anime/failover.ts");

  assert.match(streaming, /animesail:\s*"https:\/\/anisail\.com"/);
  assert.match(sources, /id:\s*'animesail'/);
  assert.match(sources, /searchEndpoint:\s*'\/\?s=:query'/);
  assert.match(sources, /adapter:\s*'animesail'/);
  assert.match(failover, /parseAnimeSailSearchResults/);
  assert.match(failover, /getAnimeSailEpisodeFromSource/);
  assert.match(failover, /source\.adapter === "animesail"/);
  assert.match(failover, /isAdultOrExplicitContent/);
});
