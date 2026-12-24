import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  buildAuditDiff,
  createCacheKey,
  emptyMetadataCache,
  getCachedPageMetadata,
  isUsablePageMetadata,
  loadMetadataCache,
  normalizeMetadataCache,
  pruneMetadataCache,
  renderDiffMarkdown,
  setCachedPageMetadata,
} from "../scripts/lib/source-pages-audit.mjs";

const root = process.cwd();

function row(overrides) {
  return {
    id: 1,
    code: "O",
    url: "https://otakudesu.digital/anime/a-sub-indo",
    storedTitle: "a",
    actualTitle: "A",
    anilistTitles: ["A"],
    matchedAnilistTitle: "A",
    anilistEpisodes: 12,
    format: "TV",
    sourceEpisodes: 12,
    titleScore: 1,
    titleMatchMode: "exact",
    titleOk: true,
    episodeOk: true,
    flags: [],
    error: null,
    ...overrides,
  };
}

test("Metadata cache stores, expires, validates, and prunes page entries", () => {
  const now = Date.parse("2026-12-24T00:00:00.000Z");
  const cache = emptyMetadataCache();
  setCachedPageMetadata(cache, {
    id: 1,
    code: "O",
    url: "https://otakudesu.digital/anime/a-sub-indo",
    actualTitle: "A",
    sourceEpisodes: 12,
    titleRaw: "Nonton A",
    ldType: "",
    fetchedAt: new Date(now).toISOString(),
  });
  assert.ok(cache.pages[createCacheKey("O", "https://otakudesu.digital/anime/a-sub-indo")]);
  assert.equal(getCachedPageMetadata(cache, "O", "https://otakudesu.digital/anime/a-sub-indo", { nowMs: now + 60_000, ttlHours: 24 }).actualTitle, "A");
  assert.equal(getCachedPageMetadata(cache, "O", "https://otakudesu.digital/anime/a-sub-indo", { nowMs: now + 25 * 3600_000, ttlHours: 24 }), null);
  assert.equal(getCachedPageMetadata(cache, "O", "https://otakudesu.digital/anime/a-sub-indo", { nowMs: now, ttlHours: 0 }), null);
  assert.equal(getCachedPageMetadata(cache, "S", "https://otakudesu.digital/anime/a-sub-indo", { nowMs: now }), null);
  assert.equal(isUsablePageMetadata({ actualTitle: "", sourceEpisodes: 12 }), false);
  assert.equal(isUsablePageMetadata({ actualTitle: "A", sourceEpisodes: 0 }), false);

  setCachedPageMetadata(cache, {
    id: 2,
    code: "N",
    url: "https://nimegami.id/b-sub-indo/",
    actualTitle: "B",
    sourceEpisodes: 10,
    fetchedAt: new Date(now).toISOString(),
  });
  pruneMetadataCache(cache, [{ code: "O", url: "https://otakudesu.digital/anime/a-sub-indo" }]);
  assert.equal(Object.keys(cache.pages).length, 1);
  assert.ok(cache.pages[createCacheKey("O", "https://otakudesu.digital/anime/a-sub-indo")]);

  assert.deepEqual(normalizeMetadataCache({ bad: true }), emptyMetadataCache());
  assert.deepEqual(loadMetadataCache(path.join(root, "reports/does-not-exist.json")), emptyMetadataCache());
});

test("Diff reports only new title, episode, and fetch problems and resolves fixed entries", () => {
  const baseline = {
    generatedForMapEntries: 4,
    results: [
      row({ id: 1 }),
      row({ id: 2, url: "https://otakudesu.digital/anime/b-sub-indo", actualTitle: "B" }),
      row({
        id: 3,
        url: "https://otakudesu.digital/anime/c-sub-indo",
        actualTitle: "C alias",
        titleOk: false,
        episodeOk: false,
        sourceEpisodes: 11,
        flags: ["title_mismatch", "episode_mismatch"],
      }),
      row({ id: 4, url: "https://otakudesu.digital/anime/d-sub-indo", actualTitle: "D", sourceEpisodes: 5, anilistEpisodes: 5 }),
      row({
        id: 6,
        url: "https://otakudesu.digital/anime/f-sub-indo",
        actualTitle: "F",
        sourceEpisodes: 11,
        episodeOk: false,
        flags: ["episode_mismatch"],
      }),
    ],
    titleReview: { aliasReviewed: [{ id: 3, reviewed: true }] },
    episodeReview: {
      items: [
        { id: 3, sourceEpisodes: 11, anilistEpisodes: 12 },
        { id: 6, sourceEpisodes: 11, anilistEpisodes: 12 },
      ],
    },
  };
  const pageEntries = [
    { id: 1, code: "O", url: "https://otakudesu.digital/anime/a-sub-indo", title: "a" },
    { id: 2, code: "O", url: "https://otakudesu.digital/anime/b-sub-indo", title: "b" },
    { id: 3, code: "O", url: "https://otakudesu.digital/anime/c-sub-indo", title: "c" },
    { id: 5, code: "N", url: "https://nimegami.id/e-sub-indo/", title: "e" },
    { id: 6, code: "O", url: "https://otakudesu.digital/anime/f-sub-indo", title: "f" },
  ];
  const currentResults = [
    row({ id: 1 }),
    row({
      id: 2,
      url: "https://otakudesu.digital/anime/b-sub-indo",
      actualTitle: "Beda Anime",
      titleOk: false,
      sourceEpisodes: 24,
      episodeOk: false,
      flags: ["title_mismatch", "episode_mismatch"],
    }),
    row({
      id: 3,
      url: "https://otakudesu.digital/anime/c-sub-indo",
      actualTitle: "C alias",
      titleOk: false,
      episodeOk: false,
      sourceEpisodes: 11,
      flags: ["title_mismatch", "episode_mismatch"],
    }),
    row({ id: 5, code: "N", url: "https://nimegami.id/e-sub-indo/", actualTitle: "E", sourceEpisodes: 12 }),
    row({ id: 6, url: "https://otakudesu.digital/anime/f-sub-indo", actualTitle: "F", sourceEpisodes: 12 }),
  ];

  const diff = buildAuditDiff({
    currentResults,
    pageEntries,
    baseline,
    baselinePath: "reports/audit-source-pages.json",
    generatedAt: "2026-12-24T00:00:00.000Z",
  });

  assert.equal(diff.baselineLoaded, true);
  assert.equal(diff.summary.addedMappings, 1);
  assert.equal(diff.summary.removedMappings, 1);
  assert.equal(diff.summary.changedMappings, 0);
  assert.equal(diff.summary.newTitleMismatches, 1);
  assert.equal(diff.summary.newEpisodeMismatches, 1);
  assert.equal(diff.summary.newEpisodeCountChanges, 0);
  assert.equal(diff.summary.newUniqueIds, 1);
  assert.deepEqual(diff.newToReview.map((item) => [item.id, item.type]).sort(), [
    [2, "episode_mismatch"],
    [2, "title_mismatch"],
  ]);
  assert.equal(diff.resolved.length, 1);
  assert.equal(diff.resolved[0].id, 6);
  assert.equal(diff.resolved[0].type, "episode_mismatch_resolved");
  const md = renderDiffMarkdown(diff);
  assert.match(md, /Selisih Baru untuk Ditinjau/);
  assert.match(md, /Beda Anime/);
  assert.match(md, /episode_mismatch_resolved/);
});

test("Reviewed aliases and counts stay accepted until a page or count changes", () => {
  const baseline = {
    results: [
      row({
        id: 3,
        url: "https://otakudesu.digital/anime/c-sub-indo",
        actualTitle: "C alias",
        titleOk: false,
        episodeOk: false,
        sourceEpisodes: 11,
        flags: ["title_mismatch", "episode_mismatch"],
      }),
    ],
    titleReview: { aliasReviewed: [{ id: 3, reviewed: true }] },
    episodeReview: { items: [{ id: 3, sourceEpisodes: 11, anilistEpisodes: 12 }] },
  };
  const pageEntries = [{ id: 3, code: "O", url: "https://otakudesu.digital/anime/c-sub-indo", title: "c" }];
  const unchanged = row({
    id: 3,
    url: "https://otakudesu.digital/anime/c-sub-indo",
    actualTitle: "C alias",
    titleOk: false,
    episodeOk: false,
    sourceEpisodes: 11,
    flags: ["title_mismatch", "episode_mismatch"],
  });
  let diff = buildAuditDiff({ currentResults: [unchanged], pageEntries, baseline });
  assert.equal(diff.summary.newTotal, 0);
  assert.equal(diff.summary.resolvedTotal, 0);

  const changedCount = { ...unchanged, sourceEpisodes: 10 };
  diff = buildAuditDiff({ currentResults: [changedCount], pageEntries, baseline });
  assert.deepEqual(diff.newToReview.map((item) => item.type), ["episode_count_changed"]);
  assert.equal(diff.summary.newEpisodeCountChanges, 1);

  const changedTitle = { ...unchanged, actualTitle: "C nama baru" };
  diff = buildAuditDiff({ currentResults: [changedTitle], pageEntries, baseline });
  assert.deepEqual(diff.newToReview.map((item) => item.type), ["title_mismatch"]);

  const changedUrl = { ...unchanged, url: "https://otakudesu.digital/anime/c-baru-sub-indo" };
  diff = buildAuditDiff({
    currentResults: [changedUrl],
    pageEntries: [{ id: 3, code: "O", url: changedUrl.url, title: "c" }],
    baseline,
  });
  assert.equal(diff.summary.changedMappings, 1);
  assert.ok(diff.newToReview.some((item) => item.type === "title_mismatch"));
  assert.ok(diff.newToReview.some((item) => item.type === "episode_mismatch"));

  const fetchError = row({ id: 3, error: "HTTP 503", actualTitle: "", sourceEpisodes: 0, titleOk: false, episodeOk: false, flags: ["fetch_error", "no_title", "no_episodes"] });
  diff = buildAuditDiff({ currentResults: [fetchError], pageEntries, baseline });
  assert.deepEqual(diff.newToReview.map((item) => item.type), ["fetch_error"]);
});

test("Current O/S/N audit report and metadata cache agree with each other", () => {
  const report = JSON.parse(fs.readFileSync(path.join(root, "reports/audit-source-pages.json"), "utf8"));
  const cache = loadMetadataCache(path.join(root, "reports/source-pages-metadata-cache.json"));
  assert.equal(report.results.length, report.summary.total);
  assert.equal(Object.keys(cache.pages).length, report.results.length);
  for (const result of report.results) {
    const cached = cache.pages[createCacheKey(result.code, result.url)];
    assert.ok(cached, `missing cache for ${result.id}`);
    assert.equal(cached.actualTitle, result.actualTitle);
    assert.equal(cached.sourceEpisodes, result.sourceEpisodes);
  }
  const pageEntries = report.results.map((result) => ({
    id: result.id,
    code: result.code,
    url: result.url,
    title: result.storedTitle,
  }));
  const diff = buildAuditDiff({
    currentResults: report.results,
    pageEntries,
    baseline: report,
    generatedAt: "2026-12-24T00:00:00.000Z",
  });
  assert.equal(diff.summary.newTotal, 0);
  assert.equal(diff.summary.resolvedTotal, 0);
});

test("Workflow schedule and manual trigger are defined for the audit", () => {
  const workflow = fs.readFileSync(
    path.join(root, ".github/workflows/audit-source-pages.yml"),
    "utf8"
  );
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /cron:\s*"0 2 \* \* 1"/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /--cache-ttl-hours 0/);
  assert.match(workflow, /--fail-on-new/);
  assert.match(workflow, /actions\/cache@v4/);
  assert.match(workflow, /issues:\s*write/);
  assert.match(workflow, /source-pages-metadata-cache\.json/);
});
