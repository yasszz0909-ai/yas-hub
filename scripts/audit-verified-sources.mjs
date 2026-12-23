#!/usr/bin/env node
/**
 * Audit offline untuk VERIFIED_SOURCE_MAP.
 *
 * Membandingkan judul anime AniList (berdasarkan ID) dengan judul yang
 * disimpulkan dari slug URL sumber. Entri dengan similarity < 0.9 ditandai
 * sebagai mismatch agar bisa diperbaiki di Fase 4.
 *
 * Penggunaan:
 *   node scripts/audit-verified-sources.mjs [--limit N] [--offset N] [--ids 1,2,3]
 *
 * Output: reports/audit-verified-sources.json
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const OUT_FILE = path.join(ROOT, "reports/audit-verified-sources.json");

const ANILIST_URL = "https://graphql.anilist.co";
const THRESHOLD = 0.9;
const DELAY_MS = 700;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseArgs(argv) {
  const args = { limit: Infinity, offset: 0, ids: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--limit") args.limit = Number(argv[++i]);
    else if (a === "--offset") args.offset = Number(argv[++i]);
    else if (a === "--ids") args.ids = argv[++i].split(",").map((x) => Number(x.trim())).filter(Number.isFinite);
  }
  return args;
}

function normalizeTitle(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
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
  if (na.length < 2 || nb.length < 2) return na === nb ? 1 : 0;
  const ba = bigrams(na);
  const bb = bigrams(nb);
  let overlap = 0;
  let totalA = 0;
  let totalB = 0;
  for (const count of ba.values()) totalA += count;
  for (const [key, count] of bb) {
    totalB += count;
    overlap += Math.min(ba.get(key) ?? 0, count);
  }
  const dice = (2 * overlap) / (totalA + totalB);
  const containment = na.includes(nb) || nb.includes(na) ? 0.1 : 0;
  return Math.min(1, dice * 0.9 + containment);
}

function titleFromUrl(url) {
  try {
    const parsed = new URL(url);
    const slug = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() ?? "");
    return slug.replace(/-sub-indo.*$/i, "").replace(/-bd$/i, "").replace(/-/g, " ").replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}

function parseMap(text) {
  const entries = [];
  const regex = /^\s*(\d+)\s*:\s*"([^"]+)"\s*,?\s*$/gm;
  let m;
  while ((m = regex.exec(text)) !== null) {
    entries.push({ id: Number(m[1]), value: m[2] });
  }
  return entries;
}

async function fetchAniListTitle(id) {
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) { id title { romaji english } }
    }
  `;
  const res = await fetch(ANILIST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: { id } }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const media = json?.data?.Media;
  if (!media) return null;
  return media.title?.romaji || media.title?.english || null;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const text = fs.readFileSync(MAP_FILE, "utf8");
  let entries = parseMap(text);
  if (args.ids) {
    const set = new Set(args.ids);
    entries = entries.filter((e) => set.has(e.id));
  }
  if (Number.isFinite(args.offset)) entries = entries.slice(args.offset);
  if (Number.isFinite(args.limit)) entries = entries.slice(0, args.limit);

  const results = [];
  let mismatch = 0;
  for (let i = 0; i < entries.length; i++) {
    const { id, value } = entries[i];
    const parts = value.split("|");
    const url = parts[1];
    const sourceTitle = (parts[2] && parts[2].trim()) || titleFromUrl(url);
    let anilistTitle = null;
    let score = 0;
    let error = null;
    try {
      anilistTitle = await fetchAniListTitle(id);
      if (anilistTitle) score = titleSimilarity(anilistTitle, sourceTitle);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    const ok = !error && anilistTitle && score >= THRESHOLD;
    if (!ok) mismatch++;
    results.push({ id, value, anilistTitle, sourceTitle, score, ok, error });
    process.stdout.write(`[${i + 1}/${entries.length}] id=${id} score=${score.toFixed(3)} ${ok ? "OK" : "MISMATCH"}\n`);
    await sleep(DELAY_MS);
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ threshold: THRESHOLD, total: results.length, mismatch, results }, null, 2));
  console.log(`\nSelesai. Total: ${results.length}, mismatch: ${mismatch}. Laporan: ${OUT_FILE}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
