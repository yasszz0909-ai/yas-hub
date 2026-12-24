import test from "node:test";
import assert from "node:assert/strict";

import {
  nimegamiQualityFromUrl,
  parseNimegamiMediaUrl,
  parseNimegamiPlayLinks,
  unescapeNimegamiPayload,
} from "../src/lib/anime-stream/nimegami-parse.ts";

const PAGE = "https://nimegami.id/demo-sub-indo/";

test("nimegami payload is unescaped", () => {
  assert.equal(unescapeNimegamiPayload('a\\"b\\/c&amp;d'), 'a"b/c&d');
});

test("nimegami play links read the current payload layout", () => {
  const html =
    '<script>["$","$L32",{"links":[' +
    '{\\"id\\":\\"a\\",\\"url\\":\\"https://akirabox.com/x/file\\",\\"playUrl\\":\\"\\",\\"quality\\":\\"360p\\",\\"kind\\":\\"episode\\",\\"episode\\":1},' +
    '{\\"id\\":\\"b\\",\\"url\\":\\"https://host/file\\",\\"playUrl\\":\\"/demo-sub-indo/streaming/1/360p/aaa/\\",\\"quality\\":\\"360p\\",\\"kind\\":\\"episode\\",\\"episode\\":1},' +
    '{\\"id\\":\\"c\\",\\"url\\":\\"https://host/file\\",\\"playUrl\\":\\"/demo-sub-indo/streaming/1/720p/bbb/\\",\\"quality\\":\\"720p\\",\\"kind\\":\\"episode\\",\\"episode\\":1},' +
    '{\\"id\\":\\"d\\",\\"url\\":\\"https://host/file\\",\\"playUrl\\":\\"/demo-sub-indo/streaming/2/480p/ccc/\\",\\"quality\\":\\"480p\\",\\"kind\\":\\"episode\\",\\"episode\\":2},' +
    '{\\"id\\":\\"e\\",\\"url\\":\\"https://host/file\\",\\"playUrl\\":\\"/demo-sub-indo/streaming/batch/720p/ddd/\\",\\"quality\\":\\"720p\\",\\"kind\\":\\"batch\\",\\"episode\\":null}' +
    "]}]</script>";
  const links = parseNimegamiPlayLinks(html, PAGE);
  assert.deepEqual(
    links.map((link) => [link.episode, link.quality]),
    [
      [1, "720p"],
      [2, "480p"],
    ]
  );
  assert.equal(links[0].url, "https://nimegami.id/demo-sub-indo/streaming/1/720p/bbb/");
});

test("nimegami play links fall back to path pattern", () => {
  const html = '<a href="/demo-sub-indo/streaming/movie_1/1080p/abc/">nonton</a>';
  const links = parseNimegamiPlayLinks(html, PAGE);
  assert.deepEqual(
    links.map((link) => [link.episode, link.quality]),
    [[1, "1080p"]]
  );
});

test("nimegami media URL ignores the unavailable placeholder", () => {
  assert.equal(
    parseNimegamiMediaUrl('<img data-src="https://834.moldocloud.com/download/x.mp4">'),
    "https://834.moldocloud.com/download/x.mp4"
  );
  assert.equal(parseNimegamiMediaUrl('<img data-src="/assets/player/video-unavailable.webp">'), null);
  assert.equal(parseNimegamiMediaUrl("<div></div>"), null);
});

test("nimegami quality is read from the media URL", () => {
  assert.equal(nimegamiQualityFromUrl("https://host/demo-ep-01-1080p.mp4"), "1080p");
  assert.equal(nimegamiQualityFromUrl("https://host/file.mp4"), undefined);
});
