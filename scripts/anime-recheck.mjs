#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const args = process.argv.slice(2);
function getArg(name) { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; }
const from = parseInt(getArg("--from") || "0", 10);
const to = parseInt(getArg("--to") || "1000", 10);
const out = getArg("--out") || "reports/anime-recheck/stage-1.json";
const logPath = getArg("--log") || "reports/anime-recheck/stage-1.log";
const concurrency = Math.max(1, parseInt(getArg("--concurrency") || "8", 10));
const delayMs = Math.max(0, parseInt(getArg("--delay") || "500", 10));
const limit = parseInt(getArg("--limit") || "0", 10); // 0 = all
const catalogPath = getArg("--catalog") || "reports/anime-recheck/catalog.json";
const stageBase = parseInt(getArg("--stage-base") || "0", 10); // e.g. 5 => stages start at 6

const BASE = "http://localhost:3000";
const FETCH_TIMEOUT_MS = 30000;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function fetchWithTimeout(url, ms, ip) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {
      signal: ctrl.signal,
      headers: ip ? { "x-forwarded-for": ip } : undefined,
    });
  } finally {
    clearTimeout(t);
  }
}

const stageNo = stageBase + Math.floor(from / 1000) + 1;
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
let slice = catalog.slice(from, to);
if (limit > 0) slice = slice.slice(0, limit);

mkdirSync(dirname(out), { recursive: true });

let existingItems = [];
let existingCounts = { ok: 0, "no-stream": 0, "no-match": 0, error: 0, skipped: 0 };
try {
  const prev = JSON.parse(readFileSync(out, "utf8"));
  if (Array.isArray(prev.items)) {
    existingItems = prev.items;
    if (prev.counts) existingCounts = prev.counts;
  }
} catch {}

const processed = new Set(existingItems.map((x) => x.animeId));
const pending = slice.filter((a) => !processed.has(a.animeId));

const logLines = [];
function log(msg) { process.stdout.write(`${new Date().toISOString()} ${msg}\n`); logLines.push(`${new Date().toISOString()} ${msg}`); }

const startedAt = new Date().toISOString();
const items = [...existingItems];
const counts = { ok: 0, "no-stream": 0, "no-match": 0, error: 0, skipped: 0 };
for (const it of items) counts[it.status] = (counts[it.status] || 0) + 1;

function persist(final = false) {
  const result = {
    stage: stageNo,
    from: from + 1,
    to: from + slice.length,
    startedAt,
    updatedAt: new Date().toISOString(),
    finishedAt: final ? new Date().toISOString() : undefined,
    counts,
    items,
  };
  writeFileSync(out, JSON.stringify(result, null, 2));
  writeFileSync(logPath, logLines.join("\n") + "\n");
}

function makeMd() {
  const mdPath = out.replace(/\.json$/, ".md");
  const noMatch = items.filter((x) => x.status === "no-match").slice(0, 20);
  const noStream = items.filter((x) => x.status === "no-stream").slice(0, 20);
  const errors = items.filter((x) => x.status === "error");
  const lowMatch = items.filter((x) => typeof x.matchScore === "number" && x.matchScore > 0 && x.matchScore < 1);
  const total = items.length;
  const pct = (n) => (total ? ((n / total) * 100).toFixed(1) : "0.0");
  const md = [];
  md.push(`# Stage ${stageNo}`);
  md.push("");
  md.push(`- Range: ${from + 1}..${from + slice.length}`);
  md.push(`- Started: ${startedAt}`);
  md.push(`- Finished: ${new Date().toISOString()}`);
  md.push("");
  md.push("## Counts");
  md.push("");
  md.push(`| status | count | % |`);
  md.push(`|---|---|---|`);
  for (const k of ["ok", "no-stream", "no-match", "error", "skipped"]) {
    md.push(`| ${k} | ${counts[k] || 0} | ${pct(counts[k] || 0)}% |`);
  }
  md.push("");
  md.push("## no-match (first 20)");
  md.push("");
  for (const x of noMatch) md.push(`- ${x.animeId} ${x.title}`);
  md.push("");
  md.push("## no-stream (first 20)");
  md.push("");
  for (const x of noStream) md.push(`- ${x.animeId} ${x.title} (${x.source})`);
  md.push("");
  md.push("## errors");
  md.push("");
  for (const x of errors) md.push(`- ${x.animeId} ${x.title}: ${x.reason}`);
  md.push("");
  md.push("## matchScore < 1");
  md.push("");
  for (const x of lowMatch) md.push(`- ${x.animeId} ${x.title}: ${x.matchScore} (${x.source})`);
  md.push("");
  writeFileSync(mdPath, md.join("\n"));
}

let completed = 0;
function maybePersist() {
  completed++;
  if (completed % 25 === 0) {
    log(`progress ${items.length}/${slice.length} (ok=${counts.ok} no-stream=${counts["no-stream"]} no-match=${counts["no-match"]} error=${counts.error})`);
    persist();
  }
}

async function processItem(a, ip) {
  const params = new URLSearchParams();
  params.set("title", a.title);
  params.set("episode", "1");
  if (a.animeId) params.set("animeId", String(a.animeId));
  if (a.malId) params.set("malId", String(a.malId));
  if (a.episodes) params.set("episodes", String(a.episodes));
  if (a.format) params.set("format", a.format);
  const url = `${BASE}/api/anime/stream?${params.toString()}`;

  let status = "error", source = "", matchedTitle = "", matchScore = 0;
  let streamCount = 0, streamTypes = [], episodeCount = 0, firstStreamUrl = "";
  let httpStatus = 0, reason = "";
  const t0 = Date.now();
  try {
    let res = await fetchWithTimeout(url, FETCH_TIMEOUT_MS, ip);
    httpStatus = res.status;
    let tries = 0;
    while (res.status === 429 && tries < 3) {
      tries++;
      await sleep(30000);
      res = await fetchWithTimeout(url, FETCH_TIMEOUT_MS, ip);
      httpStatus = res.status;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const srcs = Array.isArray(data.sources) ? data.sources : [];
    streamCount = srcs.length;
    streamTypes = [...new Set(srcs.map((s) => {
      const u = (s.url || "").toLowerCase();
      if (u.includes(".m3u8")) return "hls";
      if (u.includes(".mp4")) return "mp4";
      return "embed";
    }))];
    episodeCount = Array.isArray(data.episodes) ? data.episodes.length : 0;
    matchedTitle = data.matchedTitle || "";
    matchScore = typeof data.matchScore === "number" ? data.matchScore : 0;
    source = data.source || "";
    const sourceCount = typeof data.sourceCount === "number" ? data.sourceCount : 0;
    firstStreamUrl = srcs.length > 0 ? String(srcs[0].url || "").slice(0, 120) : "";
    if (srcs.length > 0 && firstStreamUrl) status = "ok";
    else if (source || matchedTitle) { status = "no-stream"; reason = "respons tanpa stream"; }
    else { status = "no-match"; reason = "tidak ada sumber cocok"; }
  } catch (e) {
    status = "error";
    reason = String(e.message || e).slice(0, 200);
  }
  const durationMs = Date.now() - t0;
  const item = {
    animeId: a.animeId, malId: a.malId, title: a.title, episode: 1, format: a.format,
    status, source, sourceCount, matchedTitle, matchScore, streamCount, streamTypes, episodeCount,
    firstStreamUrl, httpStatus, durationMs, reason,
  };
  items.push(item);
  counts[status] = (counts[status] || 0) + 1;
  maybePersist();
}

async function worker(slot) {
  const ip = `10.0.${Math.floor(slot / 250)}.${(slot % 250) + 1}`;
  while (true) {
    const myIdx = nextIdx++;
    if (myIdx >= pending.length) break;
    await processItem(pending[myIdx], ip);
    if (delayMs > 0) await sleep(delayMs);
  }
}

let nextIdx = 0;
const workerCount = Math.min(concurrency, Math.max(1, pending.length));
log(`start stage=${stageNo} catalog=${catalogPath} pending=${pending.length} concurrency=${workerCount}`);
await Promise.all(Array.from({ length: workerCount }, (_, slot) => worker(slot)));

persist(true);
makeMd();
log(`DONE ${JSON.stringify(counts)}`);
persist(true);
