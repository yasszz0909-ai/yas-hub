#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";

const ENDPOINT = "https://graphql.anilist.co";
const DELAY_MS = 700;
const PER_PAGE = 50;

const QUERY = `
query ($page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage currentPage lastPage }
    media(type: ANIME, isAdult: false, sort: ID) {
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

async function fetchPage(page, retries = 0) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { page, perPage: PER_PAGE } }),
  });
  if (res.status === 429) {
    if (retries >= 5) throw new Error("429 too many retries");
    console.error(`[page ${page}] 429, waiting 60s`);
    await sleep(60000);
    return fetchPage(page, retries + 1);
  }
  if (!res.ok) {
    const text = await res.text();
    if (text.includes("Page depth exceeds")) return null;
    if (retries >= 5) throw new Error(`HTTP ${res.status}: ${text.slice(0,200)}`);
    await sleep(5000);
    return fetchPage(page, retries + 1);
  }
  const json = await res.json();
  if (json.errors) {
    if (JSON.stringify(json.errors).includes("Page depth exceeds")) return null;
    throw new Error(JSON.stringify(json.errors));
  }
  return json.data.Page;
}

async function main() {
  const items = [];
  const seen = new Set();
  let page = 1;
  let hasNext = true;
  while (hasNext) {
    const data = await fetchPage(page);
    if (!data) { hasNext = false; break; }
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
    }
    hasNext = Boolean(data.pageInfo?.hasNextPage);
    console.log(`page ${page} got ${media.length} (total ${items.length}) hasNext=${hasNext}`);
    page++;
    if (hasNext) await sleep(DELAY_MS);
  }
  items.sort((a, b) => a.animeId - b.animeId);
  mkdirSync("reports/anime-recheck", { recursive: true });
  writeFileSync("reports/anime-recheck/catalog.json", JSON.stringify(items, null, 2));
  console.log(`Wrote ${items.length} items`);
}

main().catch((e) => { console.error(e); process.exit(1); });
