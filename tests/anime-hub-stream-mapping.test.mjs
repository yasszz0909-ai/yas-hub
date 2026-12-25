import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { VERIFIED_SOURCE_MAP } from "../src/lib/anime-stream/verified-sources.ts";

const root = process.cwd();
const audit = JSON.parse(
  fs.readFileSync(path.join(root, "reports/audit-source-pages.json"), "utf8")
);

const PAGE_CODES = new Set(["O", "S", "N"]);
const ALIAS_REVIEWED_IDS = [106509, 160803, 161802];
const EPISODE_REVIEWED_IDS = [
  21, 24, 45, 48, 50, 59, 129, 210, 237, 248, 343, 394, 535, 710, 721, 886,
  1594, 1668, 1695, 1816, 2404, 3667, 4744, 5034, 5112, 5277, 5690, 6171,
  6201, 6347, 6707, 7724, 7768, 8086, 8624, 8841, 9379, 9996, 10015, 10165,
  10578, 11499, 12471, 14237, 14397, 15061, 15699, 17513, 18229, 18397, 18689,
  19157, 19367, 20447, 20625, 20726, 20789, 20837, 20912, 20984, 21058, 21260,
  21277, 21379, 21394, 21679, 21804, 21825, 97592, 97645, 97767, 98515, 99147,
  99255, 99629, 100245, 101280, 102352, 102680, 104679, 107226, 108759, 111323,
  116589, 119683, 125367, 131646, 136804, 143277, 146065, 152677, 160803,
  168537, 177271, 178868, 180136, 184034, 186541, 186742, 187316, 189123,
  191656, 195571, 195604, 199007, 200294, 204011, 205896, 205909, 206949,
  213657,
];

function parseValue(id) {
  const value = VERIFIED_SOURCE_MAP[id];
  if (value === undefined) return null;
  const [code, url, ...titleParts] = value.split("|");
  return { id: Number(id), code, url, title: titleParts.join("|").trim() };
}

const allEntries = Object.keys(VERIFIED_SOURCE_MAP).map(parseValue);
const pageEntries = allEntries.filter((entry) => PAGE_CODES.has(entry.code));
const auditById = new Map(audit.results.map((row) => [row.id, row]));
const sortedIds = (ids) => [...ids].sort((a, b) => a - b);

const REMOVED_WRONG_MAPPINGS = [
  {
    id: 756,
    wrongUrl: "https://otakudesu.digital/anime/school-days-sub-indo",
    right: { id: 2476, code: "G", titleIncludes: "School Days (TV)" },
  },
  {
    id: 12079,
    wrongUrl: "https://otakudesu.digital/anime/black-rock-shooter-sub-indo",
    right: {
      id: 11285,
      code: "N",
      url: "https://nimegami.id/black-rock-shooter-sub-indo/",
    },
  },
  {
    id: 102090,
    wrongUrl: "https://otakudesu.digital/anime/yuru-yuri-ten-sub-indo",
    right: {
      id: 10495,
      code: "O",
      url: "https://otakudesu.digital/anime/yuru-yuri-sub-indo",
    },
  },
  {
    id: 103572,
    wrongUrl: "https://samehadaku.casa/anime/go-toubun-no-hanayome/",
    right: { id: 177191, code: "P", titleIncludes: "Go-toubun no Hanayome *" },
  },
  {
    id: 9181,
    wrongUrl: "https://otakudesu.digital/anime/motto-to-love-ru-sub-indo",
    right: {
      id: 3455,
      code: "O",
      url: "https://otakudesu.digital/anime/to-love-ru-sub-indo",
    },
  },
  {
    id: 101410,
    wrongUrl: "https://otakudesu.digital/anime/quanzhi-gaoshou-specials-sub-indo",
    right: { id: 98861, code: "G", titleIncludes: "Quanzhi Gaoshou" },
  },
  {
    id: 16444,
    wrongUrl:
      "https://otakudesu.digital/anime/mondaiji-tachi-ga-isekai-kara-kuru-sou-desu-yo-onsen-manyuuki-sub-indo",
    right: {
      id: 15315,
      code: "O",
      url: "https://otakudesu.digital/anime/mondaiji-tachi-ga-isekai-kara-kuru-sou-desu-yo-sub-indo",
    },
  },
];

test("Every O/S/N mapping entry has a matching page audit and no page is reused", () => {
  assert.equal(
    audit.generatedForMapEntries,
    allEntries.length,
    "audit report must be regenerated after changing the mapping"
  );
  assert.equal(pageEntries.length, audit.summary.total);
  assert.equal(audit.results.length, audit.summary.total);

  const counts = {};
  for (const entry of pageEntries) counts[entry.code] = (counts[entry.code] || 0) + 1;
  assert.deepEqual(counts, audit.summary.byCode);
  assert.equal(
    new Set(pageEntries.map((entry) => entry.url)).size,
    pageEntries.length,
    "one O/S/N page must not be mapped to two different anime IDs"
  );

  assert.equal(audit.summary.fetchError, 0);
  assert.equal(audit.summary.noEpisodes, 0);

  // Host samehadaku lama hanya mengalihkan (301) ke samehadaku.casa. Peta
  // sumber kini memakai host tujuan, sedangkan audit halaman dicatat saat
  // masih memakai host lama. Halaman dan path-nya sama, jadi kedua host
  // disamakan sebelum dibandingkan.
  const canonicalHost = (url) => url.replace("://v1.samehadaku.si/", "://samehadaku.casa/");

  for (const entry of pageEntries) {
    const row = auditById.get(entry.id);
    assert.ok(row, `missing page audit for ${entry.id}`);
    assert.equal(row.code, entry.code, `source code mismatch for ${entry.id}`);
    assert.equal(
      canonicalHost(row.url),
      canonicalHost(entry.url),
      `URL changed without page audit for ${entry.id}`
    );
    assert.equal(row.storedTitle, entry.title, `stored title mismatch for ${entry.id}`);
    assert.ok(row.actualTitle, `empty page title for ${entry.id}`);
    assert.ok(row.sourceEpisodes > 0, `no episodes on page for ${entry.id}`);
    assert.equal(row.error, null, `page fetch failed for ${entry.id}`);
    assert.ok(
      row.anilistTitles.includes(row.matchedAnilistTitle),
      `matched title is not an AniList title for ${entry.id}`
    );
    assert.ok(
      row.titleOk || ALIAS_REVIEWED_IDS.includes(entry.id),
      `unreviewed title mismatch for ${entry.id}: ${row.actualTitle}`
    );
    assert.equal(
      row.episodeOk,
      row.anilistEpisodes !== null && row.sourceEpisodes === row.anilistEpisodes,
      `episode audit flag is inconsistent for ${entry.id}`
    );
  }

  for (const row of audit.results) {
    const entry = parseValue(row.id);
    assert.ok(entry && PAGE_CODES.has(entry.code), `audit row has no O/S/N mapping: ${row.id}`);
    assert.equal(canonicalHost(entry.url), canonicalHost(row.url));
  }
});

test("Title mismatches and episode count differences are explicitly reviewed, never another anime", () => {
  assert.deepEqual(
    sortedIds(audit.titleReview.aliasReviewed.map((item) => item.id)),
    sortedIds(ALIAS_REVIEWED_IDS)
  );
  for (const item of audit.titleReview.aliasReviewed) {
    assert.equal(item.reviewed, true);
    assert.ok(item.catatan && item.catatan.length > 0);
  }

  const items = audit.episodeReview.items;
  assert.equal(items.length, audit.episodeReview.totalReviewed);
  assert.equal(items.length, audit.summary.episodeMismatch);
  assert.equal(audit.episodeReview.unreviewed, 0);
  assert.deepEqual(
    sortedIds(items.map((item) => item.id)),
    sortedIds(EPISODE_REVIEWED_IDS),
    "episode count mismatches changed; review them before updating this test"
  );
  assert.equal(
    new Set(items.map((item) => item.id)).size,
    items.length,
    "duplicate episode review entries"
  );

  const itemById = new Map(items.map((item) => [item.id, item]));
  const expectedCategories = {
    anilist_unknown: audit.summary.anilistEpisodesUnknown,
    same_anime_more_episodes: audit.summary.episodeMore,
    same_anime_fewer_episodes: audit.summary.episodeFewer,
  };

  for (const item of items) {
    const row = auditById.get(item.id);
    assert.ok(row, `reviewed episode mismatch has no page audit: ${item.id}`);
    assert.equal(item.reviewed, true);
    assert.ok(item.reason && item.reason.length > 0);
    assert.equal(item.code, row.code);
    assert.equal(item.actualTitle, row.actualTitle);
    assert.equal(item.sourceEpisodes, row.sourceEpisodes);
    assert.equal(item.anilistEpisodes, row.anilistEpisodes);
    assert.ok(
      row.titleOk || ALIAS_REVIEWED_IDS.includes(item.id),
      `episode mismatch also has an unreviewed title: ${item.id}`
    );
    if (row.anilistEpisodes === null) {
      assert.equal(item.category, "anilist_unknown");
    } else if (row.sourceEpisodes > row.anilistEpisodes) {
      assert.equal(item.category, "same_anime_more_episodes");
    } else {
      assert.equal(item.category, "same_anime_fewer_episodes");
    }
  }

  const categoryCounts = {};
  for (const item of items) {
    categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
  }
  assert.deepEqual(categoryCounts, expectedCategories);

  for (const row of audit.results) {
    const isMismatch =
      row.anilistEpisodes === null || row.sourceEpisodes !== row.anilistEpisodes;
    assert.equal(row.episodeOk, !isMismatch);
    if (isMismatch) {
      assert.ok(
        itemById.has(row.id),
        `unreviewed episode count mismatch for ${row.id} (${row.actualTitle})`
      );
    } else {
      assert.equal(itemById.has(row.id), false, `reviewed item is actually an exact match: ${row.id}`);
    }
    assert.equal(
      row.format === "MOVIE" && row.sourceEpisodes > 1,
      false,
      `movie mapped to a multi-episode page: ${row.id}`
    );
  }
  assert.equal(audit.summary.movieMultiEpisode, 0);
});

test("Wrong-target mappings for School Days, Black Rock Shooter, Yuru Yuri, Go-toubun and other removed cases stay absent from O/S/N", () => {
  assert.deepEqual(
    sortedIds(audit.corrections.removedWrongMappings.map((item) => item.id)),
    sortedIds(REMOVED_WRONG_MAPPINGS.map((item) => item.id))
  );

  for (const item of REMOVED_WRONG_MAPPINGS) {
    const wrongUrlUsed = pageEntries.some((entry) => entry.url === item.wrongUrl);
    assert.equal(
      wrongUrlUsed,
      false,
      `${item.id} must not map to another anime's page: ${item.wrongUrl}`
    );

    const current = parseValue(item.id);
    if (current) {
      assert.equal(
        PAGE_CODES.has(current.code),
        false,
        `${item.id} must not use an O/S/N mapping without a new page audit`
      );
      assert.notEqual(current.url, item.wrongUrl);
    }

    const right = parseValue(item.right.id);
    assert.ok(right, `missing corrected target ${item.right.id} for case ${item.id}`);
    assert.equal(right.code, item.right.code);
    if (item.right.url) assert.equal(right.url, item.right.url);
    if (item.right.titleIncludes) assert.ok(right.title.includes(item.right.titleIncludes));

    if (PAGE_CODES.has(right.code)) {
      const row = auditById.get(right.id);
      assert.ok(row, `correct target page not audited for ${right.id}`);
      assert.equal(row.url, right.url);
      assert.equal(row.titleOk, true, `correct target title mismatch for ${right.id}`);
      assert.equal(row.episodeOk, true, `correct target episode mismatch for ${right.id}`);
    }
  }
});

test("Aggressive Retsuko ONA (101571) points to the 2018 page and not the 2016 series", () => {
  const entry = parseValue(101571);
  assert.ok(entry, "Aggressive Retsuko ONA mapping is missing");
  assert.equal(entry.code, "N");
  assert.equal(entry.url, "https://nimegami.id/aggressive-retsuko-ona-sub-indo/");
  assert.notEqual(entry.url, "https://nimegami.id/aggressive-retsuko-sub-indo/");
  assert.equal(
    pageEntries.some((row) => /\/aggressive-retsuko-sub-indo\/?$/.test(row.url)),
    false,
    "2016 Aggressive Retsuko page must not be used by an O/S/N mapping"
  );

  const oldSeries = parseValue(21726);
  assert.ok(oldSeries);
  assert.equal(oldSeries.code, "P");
  assert.match(oldSeries.title, /Aggressive Retsuko/);

  const row = auditById.get(101571);
  assert.ok(row);
  assert.equal(row.actualTitle, "Aggressive Retsuko (ONA)");
  assert.equal(row.sourceEpisodes, 10);
  assert.equal(row.anilistEpisodes, 10);
  assert.equal(row.titleOk, true);
  assert.equal(row.episodeOk, true);

  const replacement = audit.corrections.replacedWrongMappings.find(
    (item) => item.id === 101571
  );
  assert.ok(replacement);
  assert.equal(replacement.from, "https://nimegami.id/aggressive-retsuko-sub-indo/");
  assert.equal(replacement.to, entry.url);
});
