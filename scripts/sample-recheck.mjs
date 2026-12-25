#!/usr/bin/env node
// Sample 10 random anime per extra stage (6..N) against the live stream endpoint.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const BASE = "http://localhost:3000";
const DIR = "reports/anime-recheck";
const DELAY_MS = 1200;
const FETCH_TIMEOUT_MS = 60000;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

// deterministic shuffle helper
let seed = 20261225;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function pick(items, n) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(n, copy.length));
}

const files = readdirSync(DIR)
  .filter((f) => /^stage-\d+\.json$/.test(f))
  .map((f) => ({ f, n: parseInt(f.match(/\d+/)[0], 10) }))
  .filter((x) => x.n >= 6)
  .sort((a, b) => a.n - b.n);

const catMap = new Map([
  ...JSON.parse(readFileSync(`${DIR}/catalog.json`, "utf8")),
  ...JSON.parse(readFileSync(`${DIR}/catalog-extra.json`, "utf8")),
].map((x) => [x.animeId, x]));

const results = [];
let reqNo = 0;
for (const { f, n } of files) {
  const d = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8"));
  const stage = d.stage || n;
  const picks = pick(d.items || [], 10);
  const stageRes = { stage, picks: [] };
  for (const a of picks) {
    const params = new URLSearchParams();
    params.set("title", a.title);
    params.set("episode", "1");
    if (a.animeId) params.set("animeId", String(a.animeId));
    if (a.malId) params.set("malId", String(a.malId));
    const cat = catMap.get(a.animeId);
    if (cat && cat.episodes) params.set("episodes", String(cat.episodes));
    if (a.format) params.set("format", a.format);
    const url = `${BASE}/api/anime/stream?${params.toString()}`;
    const ip = `10.0.3.${(reqNo % 250) + 1}`;
    reqNo++;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    let rec = { animeId: a.animeId, title: a.title, httpStatus: 0, streamCount: 0, placeholder: false, episodeCount: 0, matchScore: 0, source: "", error: "" };
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { "x-forwarded-for": ip } });
      rec.httpStatus = res.status;
      if (res.ok) {
        const data = await res.json();
        const srcs = Array.isArray(data.sources) ? data.sources : [];
        rec.streamCount = srcs.length;
        rec.firstStreamUrl = srcs.length ? String(srcs[0].url || "").slice(0, 120) : "";
        rec.placeholder = /\{(sub|dub)\}/.test(rec.firstStreamUrl);
        rec.episodeCount = Array.isArray(data.episodes) ? data.episodes.length : 0;
        rec.matchScore = typeof data.matchScore === "number" ? data.matchScore : 0;
        rec.source = data.source || "";
      } else {
        rec.error = `HTTP ${res.status}`;
      }
    } catch (e) {
      rec.error = String(e.message || e).slice(0, 120);
    } finally {
      clearTimeout(t);
    }
    stageRes.picks.push(rec);
    console.log(`stage ${stage} #${stageRes.picks.length} id=${a.animeId} http=${rec.httpStatus} streams=${rec.streamCount} placeholder=${rec.placeholder} eps=${rec.episodeCount}`);
    await sleep(DELAY_MS);
  }
  results.push(stageRes);
  writeFileSync(`${DIR}/samples.json`, JSON.stringify({ generatedAt: new Date().toISOString(), stages: results }, null, 2));
}
console.log(`sample done: ${reqNo} requests`);
