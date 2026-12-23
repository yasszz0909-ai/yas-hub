#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const OUT_FILE = path.join(ROOT, "reports/audit-verified-full.json");

const ANILIST_URL = "https://graphql.anilist.co";
const THRESHOLD = 0.9;
const BATCH_SIZE = 40;
const DELAY_MS = 2500;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function normalizeTitle(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
const ROMAN_SEASON = { ii:2, iii:3, iv:4, v:5, vi:6, vii:7, viii:8, ix:9, x:10 };
function seasonSignature(normalized) {
  const season = normalized.match(/\bseason (\d+)\b/);
  if (season) return `season:${season[1]}`;
  const nth = normalized.match(/\b(\d+)(?:st|nd|rd|th) season\b/);
  if (nth) return `season:${nth[1]}`;
  const part = normalized.match(/\b(?:part|cour) (\d+)\b/);
  if (part) return `part:${part[1]}`;
  if (/\bfinal season\b/.test(normalized)) return "final";
  const roman = normalized.match(/\b(ii|iii|iv|v|vi|vii|viii|ix|x)$/);
  if (roman) return `season:${ROMAN_SEASON[roman[1]]}`;
  const trailing = normalized.match(/\b(\d{1,2})$/);
  if (trailing) return `num:${trailing[1]}`;
  return "";
}
function bigrams(value) {
  const map = new Map();
  for (let i = 0; i < value.length - 1; i++) {
    const key = value.slice(i, i + 2);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}
function titleSimilarity(a, b) {
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const STOP = new Set(["no", "the", "of", "to", "and", "a", "an", "in", "on", "for", "is", "wa", "ga", "ni", "wo"]);
  const wordsA = na.split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  const wordsB = nb.split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  if (wordsA.length > 0 && wordsB.length > 0) {
    const setB = new Set(wordsB);
    if (!wordsA.some((w) => setB.has(w))) return 0;
  }
  if (na.length < 2 || nb.length < 2) return na === nb ? 1 : 0;
  const ba = bigrams(na);
  const bb = bigrams(nb);
  let overlap = 0, totalA = 0, totalB = 0;
  for (const count of ba.values()) totalA += count;
  for (const [key, count] of bb) { totalB += count; overlap += Math.min(ba.get(key) ?? 0, count); }
  const dice = (2 * overlap) / (totalA + totalB);
  const containment = na.includes(nb) || nb.includes(na) ? 0.1 : 0;
  let score = Math.min(1, dice * 0.9 + containment);
  const sa = seasonSignature(na);
  const sb = seasonSignature(nb);
  if (sa !== sb) score *= sa === "" || sb === "" ? 0.8 : 0.3;
  return score;
}
function titleFromUrl(url) {
  try {
    const parsed = new URL(url);
    const slug = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() ?? "");
    return slug.replace(/-sub-indo.*$/i, "").replace(/-bd$/i, "").replace(/-/g, " ").replace(/\s+/g, " ").trim();
  } catch { return ""; }
}
function parseMap(text) {
  const entries = [];
  const regex = /^\s*(\d+)\s*:\s*"([^"]+)"\s*,?\s*$/gm;
  let m;
  while ((m = regex.exec(text)) !== null) entries.push({ id: Number(m[1]), value: m[2] });
  return entries;
}
async function fetchTitles(ids) {
  const query = `query ($ids: [Int]) { Page(perPage: ${ids.length}) { media(id_in: $ids) { id title { romaji english } } } }`;
  const res = await fetch(ANILIST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: { ids } }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const map = new Map();
  for (const media of json?.data?.Page?.media ?? []) {
    map.set(media.id, media.title?.romaji || media.title?.english || null);
  }
  return map;
}

async function main() {
  const text = fs.readFileSync(MAP_FILE, "utf8");
  const entries = parseMap(text);
  const titleMap = new Map();
  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE).map((e) => e.id);
    try {
      const fetched = await fetchTitles(batch);
      for (const [id, title] of fetched) titleMap.set(id, title);
    } catch (e) {
      console.error(`Batch ${i} gagal:`, e instanceof Error ? e.message : e);
    }
    process.stdout.write(`Fetched ${Math.min(i + BATCH_SIZE, entries.length)}/${entries.length}\n`);
    await sleep(DELAY_MS);
  }
  // retry missing
  let missing = entries.map((e) => e.id).filter((id) => !titleMap.has(id));
  for (let attempt = 0; attempt < 3 && missing.length > 0; attempt++) {
    process.stdout.write(`Retry ${attempt + 1}: ${missing.length}\n`);
    const still = [];
    for (const id of missing) {
      try {
        const fetched = await fetchTitles([id]);
        const t = fetched.get(id);
        if (t) titleMap.set(id, t); else still.push(id);
      } catch { still.push(id); }
      await sleep(1000);
    }
    missing = still;
  }

  const results = [];
  let mismatch = 0;
  const urlCounts = new Map();
  for (const entry of entries) {
    const parts = entry.value.split("|");
    const code = parts[0];
    const url = parts[1];
    const storedTitle = parts[2]?.trim();
    const sourceTitle = storedTitle || titleFromUrl(url);
    const anilistTitle = titleMap.get(entry.id) || null;
    const score = anilistTitle ? titleSimilarity(anilistTitle, sourceTitle) : 0;
    const ok = Boolean(anilistTitle) && score >= THRESHOLD;
    if (!ok) mismatch++;
    urlCounts.set(url, (urlCounts.get(url) ?? 0) + 1);
    results.push({ id: entry.id, code, url, anilistTitle, sourceTitle, score, ok, duplicateUrl: urlCounts.get(url) > 1 });
  }

  // duplicate urls
  const dupUrls = Array.from(urlCounts.entries()).filter(([, c]) => c > 1);
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ threshold: THRESHOLD, total: results.length, mismatch, duplicateUrlCount: dupUrls.length, duplicateUrls: dupUrls.map(([u, c]) => ({ url: u, count: c })), results }, null, 2));
  console.log(`\nSelesai. Total: ${results.length}, mismatch: ${mismatch}, duplicate URLs: ${dupUrls.length}. Laporan: ${OUT_FILE}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
