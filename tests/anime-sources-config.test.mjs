import test from "node:test";
import assert from "node:assert/strict";

import {
  ANIME_SOURCE_CONFIG,
  buildEmbedUrlFromTemplate,
  buildSourceAdapterPlans,
  fillSourceTemplate,
  findSourceByCode,
  formatSourceId,
  validateSourceConfig,
} from "../src/lib/anime-stream/sources-config.ts";
import { collectRuleMatches } from "../src/lib/anime-stream/rule-match.ts";

test("source config is valid and codes are unique", () => {
  assert.deepEqual(validateSourceConfig(), []);
  assert.equal(findSourceByCode("G")?.id, "megaplay");
  assert.equal(findSourceByCode("D")?.id, "animedoc");
  assert.equal(findSourceByCode("?") , undefined);
});

test("adapter plans are built from enabled config in priority order", () => {
  const plans = buildSourceAdapterPlans();
  const names = plans.map((plan) => plan.name);
  // Anivexa dan AnimeDoc dinonaktifkan di konfigurasi, jadi tidak dimuat.
  assert.ok(!names.includes("Anivexa"));
  assert.ok(!names.includes("AnimeDoc"));
  // Sumber tanpa adapter stream tidak membuat adapter.
  assert.ok(!names.includes("Anivexa"));
  assert.deepEqual(
    names,
    [
      "Otakudesu",
      "Samehadaku",
      "Nimegami",
      "Miruro",
      "AniPm",
      "MegaPlay",
      "Internet Archive",
      "JustPlay",
    ]
  );
  // VidLink dinonaktifkan karena pemutarnya masih error.
  assert.ok(!names.includes("VidLink"));
  const priorities = plans.map((plan) => plan.priority);
  assert.deepEqual(priorities, [...priorities].sort((a, b) => a - b));
  assert.equal(plans.find((plan) => plan.name === "MegaPlay")?.baseUrl, "https://megaplay.buzz");
});

test("a rules source is added by configuration only", () => {
  const source = {
    id: "demo",
    name: "Demo",
    priority: 99,
    enabled: true,
    refreshMinutes: 60,
    hosts: ["demo.test"],
    adapter: "rules",
    match: "search",
    baseUrl: "https://demo.test",
    rules: {
      searchUrl: "{base}/search?q={query}",
      searchItemPattern: '<a href="(?<url>[^"]+)"[^>]*>(?<title>[^<]+)</a>',
      episodeUrl: "{base}/anime/{id}",
      episodeItemPattern: '<a href="(?<url>[^"]*-episode-(?<episode>\\d+)[^"]*)">',
      streamPattern: '<source src="(?<url>[^"]+\\.mp4)"[^>]*data-quality="(?<quality>[^"]+)"',
    },
  };
  const plans = buildSourceAdapterPlans([source]);
  assert.equal(plans.length, 1);
  assert.equal(plans[0].name, "Demo");
  assert.equal(plans[0].priority, 99);
  assert.equal(plans[0].kind, "rules");
});

test("VidLink is a rules source in embed mode at the lowest priority", () => {
  const source = ANIME_SOURCE_CONFIG.find((item) => item.id === "vidlink");
  assert.ok(source);
  assert.equal(source.adapter, "rules");
  assert.equal(source.match, "anilist");
  assert.equal(source.rules.embedMode.path, "/anime/{id}/{episode}/{sub}");
  assert.equal(source.enabled, false);
  assert.equal(source.priority, Math.max(...ANIME_SOURCE_CONFIG.map((item) => item.priority)));
});

test("config templates fill ids and URLs", () => {
  const source = ANIME_SOURCE_CONFIG.find((item) => item.id === "anipm");
  assert.ok(source);
  assert.equal(formatSourceId(source, "anilist", 21), "21");
  assert.equal(formatSourceId(source, "mal", 21), "mal-21");
  assert.equal(
    fillSourceTemplate(source.embedPath.anilist, { id: 21, episode: 3, sub: "sub" }),
    "/embed/ani/21/3/sub"
  );
});

test("embed templates fill {sub} and build valid AniPm/MegaPlay URLs", () => {
  const anipm = ANIME_SOURCE_CONFIG.find((item) => item.id === "anipm");
  const megaplay = ANIME_SOURCE_CONFIG.find((item) => item.id === "megaplay");
  assert.ok(anipm && megaplay);
  assert.equal(
    buildEmbedUrlFromTemplate(anipm.embedPath.anilist, "https://ani.pm", {
      id: 10804,
      episode: 1,
      sub: "sub",
    }),
    "https://ani.pm/embed/ani/10804/1/sub"
  );
  assert.equal(
    buildEmbedUrlFromTemplate(anipm.embedPath.mal, "https://ani.pm/", {
      id: 10804,
      episode: 2,
      sub: "dub",
    }),
    "https://ani.pm/embed/mal/10804/2/dub"
  );
  assert.equal(
    buildEmbedUrlFromTemplate(megaplay.embedPath.anilist, "https://megaplay.buzz", {
      id: 21,
      episode: 3,
      sub: "sub",
    }),
    "https://megaplay.buzz/stream/ani/21/3/sub"
  );
  assert.ok(
    !buildEmbedUrlFromTemplate(anipm.embedPath.anilist, "https://ani.pm", {
      id: 10804,
      episode: 1,
      sub: "sub",
    }).includes("{sub}")
  );
  assert.equal(
    buildEmbedUrlFromTemplate("/embed/{id}/{episode}", "https://ani.pm", {
      id: 5,
      episode: 1,
      sub: "dub",
    }),
    "https://ani.pm/embed/5/1/dub"
  );
});

test("rule matches read named groups and resolve relative URLs", () => {
  const html =
    '<a href="/anime/demo">Demo Show</a>' +
    '<a href="/anime/demo-episode-2">Demo Show Episode 2</a>';
  const links = collectRuleMatches(
    html,
    '<a href="(?<url>[^"]+)"[^>]*>(?<title>[^<]+)</a>',
    "https://demo.test"
  );
  assert.equal(links.length, 2);
  assert.equal(links[0].url, "https://demo.test/anime/demo");
  assert.equal(links[0].title, "Demo Show");
});
