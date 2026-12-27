import test from "node:test";
import assert from "node:assert/strict";

import {
  OtakudesuAdapter,
  parseMirrors,
} from "../src/lib/animehub/sources/otakudesu.ts";

const listHtml = `
<div class="venz">
  <div class='detpost'>
    <div class='epz'>Episode 12</div>
    <div class="thumb">
      <a href="https://otakudesu.host/anime/ao-hako-s2-sub-indo/">
        <img src="https://otakudesu.host/wp-content/uploads/2026/10/160135.jpg" />
      </a>
      <h2 class="jdlflm">Ao no Hako Season 2</h2>
    </div>
  </div>
</div>
<a class="next page-numbers" href="https://otakudesu.host/ongoing-anime/page/2/">Next</a>
`;

const detailHtml = `
<div class="venser">
  <div class='jdlrx'><h1>Yozakura-san Chi no Daisakusen Season 2 Part 2 Subtitle Indonesia <span>x</span></h1></div>
  <div class='fotoanime'><img src="https://otakudesu.host/wp-content/uploads/2026/10/160135.jpg" /></div>
  <div class="infozin"><div class="infozingle">
    <p><span><b>Judul</b>: Yozakura-san Chi no Daisakusen Season 2 Part 2</span></p>
    <p><span><b>Japanese</b>: 夜桜さんちの大作戦</span></p>
    <p><span><b>Tipe</b>: TV</span></p>
    <p><span><b>Status</b>: Ongoing</span></p>
    <p><span><b>Total Episode</b>: 12</span></p>
    <p><span><b>Tanggal Rilis</b>: Okt 11, 2026</span></p>
    <p><span><b>Genre</b>: <a href="/genres/action/" rel="tag">Action</a>, <a href="/genres/comedy/" rel="tag">Comedy</a></span></p>
  </div></div>
  <div class='sinopc'><p>Sinopsis resmi.</p></div>
</div>
<div class="episodelist"><ul>
  <li><span><a href="https://otakudesu.host/episode/yscnd-s2-p2-episode-2-sub-indo/">Judul Episode 2 Subtitle Indonesia</a></span><span class='zeebr'>20 Desember,2026</span></li>
  <li><span><a href="https://otakudesu.host/episode/yscnd-s2-p2-episode-1-sub-indo/">Judul Episode 1 Subtitle Indonesia</a></span><span class='zeebr'>13 Desember,2026</span></li>
</ul></div>
`;

class FakeClient {
  constructor(html) {
    this.html = html;
  }
  async requestText() {
    return this.html;
  }
}

test("daftar ongoing dibaca dari kartu detpost", async () => {
  const adapter = new OtakudesuAdapter("https://otakudesu.host", new FakeClient(listHtml));
  const result = await adapter.discoverPage("ongoing", 1);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].title, "Ao no Hako Season 2");
  assert.equal(result.items[0].sourceId, "ao-hako-s2-sub-indo");
  assert.equal(result.items[0].sourceStatus, "ONGOING");
  assert.equal(result.hasNextPage, true);
});

test("detail anime membaca metadata, poster, sinopsis, genre, dan episode", async () => {
  const adapter = new OtakudesuAdapter("https://otakudesu.host", new FakeClient(detailHtml));
  const detail = await adapter.fetchAnimeDetail("yscnd-s2-p2-sub-indo", "ONGOING");
  assert.equal(detail.title, "Yozakura-san Chi no Daisakusen Season 2 Part 2");
  assert.equal(detail.posterUrl, "https://otakudesu.host/wp-content/uploads/2026/10/160135.jpg");
  assert.equal(detail.synopsis, "Sinopsis resmi.");
  assert.equal(detail.type, "TV");
  assert.equal(detail.sourceStatus, "ONGOING");
  assert.equal(detail.totalEpisodes, 12);
  assert.equal(detail.year, 2026);
  assert.deepEqual(detail.genres, ["Action", "Comedy"]);
  assert.equal(detail.episodes.length, 2);
  assert.deepEqual(detail.episodes.map((episode) => episode.number), [1, 2]);
  assert.equal(detail.episodes[0].airedAt, "2026-12-13");
});

test("mirror dan action dinamis dibaca dari halaman episode", () => {
  const mirror = Buffer.from(JSON.stringify({ id: 209097, i: 1, q: "720p" })).toString("base64");
  const html = `
    <a data-content="${mirror}">filedon</a>
    <script>
      $.ajax("x", {data: {action:"aa1208d27f29ca340c92c66d1926f13f"}})
      .done(function() {
        $.ajax("x", {data: {nonce: window.__x__nonce, action:"2a3505c93b0035d3f455df82bf976b84"}});
      });
    </script>
  `;
  const parsed = parseMirrors(html, "https://otakudesu.host");
  assert.equal(parsed.mirrors.length, 1);
  assert.equal(parsed.mirrors[0].quality, "720p");
  assert.equal(parsed.mirrors[0].server, "filedon");
  assert.equal(parsed.nonceAction, "aa1208d27f29ca340c92c66d1926f13f");
  assert.equal(parsed.action, "2a3505c93b0035d3f455df82bf976b84");
});

test("mirror tidak dikenal tetap diabaikan, bukan dianggap stream", () => {
  const parsed = parseMirrors(`<a data-content="bukan-base64">rusak</a>`, "https://otakudesu.host");
  assert.equal(parsed.mirrors.length, 0);
  assert.equal(parsed.action, "");
});
