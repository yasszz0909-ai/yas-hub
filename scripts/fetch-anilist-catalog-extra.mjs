#!/usr/bin/env node
// Enumerate AniList anime per seasonYear (1940..2027), sort by ID, save to
// reports/anime-recheck/catalog-extra.json (excluding IDs already in catalog.json).
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";

const ENDPOINT = "https://graphql.anilist.co";
const DELAY_MS = 2200; // stay under 30 requests/minute
const PER_PAGE = 50;
const FIRST_YEAR = 1940;
const LAST_YEAR = 2027;
const OUT_PATH = "reports/anime-recheck/catalog-extra.json";
const PARTIAL_PATH = "reports/anime-recheck/catalog-extra.partial.json";

const QUERY = `
query ($page: Int, $perPage: Int, $year: Int) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage currentPage }
    media(type: ANIME, isAdult: false, seasonYear: $year, sort: ID) {
      id
      idMal
      title { romaji english }
      synonyms
      episodes
      format
    }
  }
}
`;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function fetchPage(page, year, retries = 0) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { page, perPage: PER_PAGE, year } }),
  });
  if (res.status === 429) {
    if (retries >= 8) throw new Error(`year ${year} page ${page}: 429 too many retries`);
    console.error(`[year ${year} page ${page}] 429, waiting 60s`);
    await sleep(60000);
    return fetchPage(page, year, retries + 1);
  }
  if (!res.ok) {
    const text = await res.text();
    if (retries >= 8) throw new Error(`year ${year} page ${page}: HTTP ${res.status}: ${text.slice(0, 200)}`);
    console.error(`[year ${year} page ${page}] HTTP ${res.status}, waiting 10s`);
    await sleep(10000);
    return fetchPage(page, year, retries + 1);
  }
  const json = await res.json();
  if (json.errors) {
    if (retries >= 3) throw new Error(JSON.stringify(json.errors));
    await sleep(5000);
    return fetchPage(page, year, retries + 1);
  }
  return json.data.Page;
}

function loadPartial() {
  if (!existsSync(PARTIAL_PATH)) return { yearsDone: [], items: [] };
  try {
    const p = JSON.parse(readFileSync(PARTIAL_PATH, "utf8"));
    return { yearsDone: Array.isArray(p.yearsDone) ? p.yearsDone : [], items: Array.isArray(p.items) ? p.items : [] };
  } catch {
    return { yearsDone: [], items: [] };
  }
}

function savePartial(doneYears, items) {
  writeFileSync(PARTIAL_PATH, JSON.stringify({ yearsDone: doneYears, items }));
}

async function main() {
  mkdirSync("reports/anime-recheck", { recursive: true });
  const partial = loadPartial();
  const yearsDone = new Set(partial.yearsDone);
  const items = partial.items;
  const seen = new Set(items.map((x) => x.animeId));
  console.log(`resume: yearsDone=${yearsDone.size} items=${items.length}`);

  for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
    if (yearsDone.has(year)) continue;
    let page = 1;
    let hasNext = true;
    let yearCount = 0;
    while (hasNext) {
      const data = await fetchPage(page, year);
      const media = data.media || [];
      for (const m of media) {
        const title = m.title?.romaji || m.title?.english;
        if (!title) continue;
        if (seen.has(m.id)) continue;
        seen.add(m.id);
        items.push({
          animeId: m.id,
          malId: m.idMal ?? null,
          title,
          titleEnglish: m.title?.english || null,
          synonyms: Array.isArray(m.synonyms) ? m.synonyms.filter(Boolean) : [],
          episodes: typeof m.episodes === "number" ? m.episodes : null,
          format: m.format || null,
        });
        yearCount++;
      }
      hasNext = Boolean(data.pageInfo?.hasNextPage);
      console.log(`year ${year} page ${page} got ${media.length} (year ${yearCount}, total ${items.length}) hasNext=${hasNext}`);
      page++;
      if (hasNext) await sleep(DELAY_MS);
    }
    yearsDone.add(year);
    savePartial([...yearsDone], items);
    await sleep(DELAY_MS);
  }

  const oldCatalog = JSON.parse(readFileSync("reports/anime-recheck/catalog.json", "utf8"));
  const oldIds = new Set(oldCatalog.map((x) => x.animeId));
  const extra = items.filter((x) => !oldIds.has(x.animeId));
  extra.sort((a, b) => a.animeId - b.animeId);
  writeFileSync(OUT_PATH, JSON.stringify(extra, null, 2));
  console.log(`Wrote ${extra.length} extra items (catalog ${oldCatalog.length}, enumerated ${items.length})`);
}

main().catch((e) => { console.error(e); process.exit(1); });
