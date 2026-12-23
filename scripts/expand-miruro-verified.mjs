#!/usr/bin/env node
/**
 * Perluas VERIFIED_SOURCE_MAP dengan sumber Miruro (kode M).
 *
 * Script ini membaca reports/anilist-top-5000.json, lalu memeriksa ID AniList
 * yang belum ada di peta. Request ke Miruro dibatasi agar tidak terkena 429.
 *
 * Penggunaan:
 *   node scripts/expand-miruro-verified.mjs [--limit N] [--offset N] [--episodes-only]
 *
 * Hasil ditulis ke reports/miruro-expansion.json. Jalankan apply-expansion-verified.mjs
 * dengan file laporan yang sesuai, atau gabungkan manual setelah review.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ANILIST_FILE = path.join(ROOT, "reports/anilist-top-5000.json");
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const OUT_FILE = path.join(ROOT, "reports/miruro-expansion.json");
const MIRURO_BASE = "https://api.hiyori.tv";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function parseArgs(argv) {
  const args = { limit: Infinity, offset: 0, episodesOnly: false, delay: 700 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--limit") args.limit = Number(argv[++i]) || Infinity;
    else if (argv[i] === "--offset") args.offset = Number(argv[++i]) || 0;
    else if (argv[i] === "--delay") args.delay = Math.max(300, Number(argv[++i]) || 700);
    else if (argv[i] === "--episodes-only") args.episodesOnly = true;
  }
  return args;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url, lastRequest) {
  let lastStatus = 0;
  for (let attempt = 0; attempt < 4; attempt++) {
    const wait = Math.max(0, lastRequest.delay - (Date.now() - lastRequest.at));
    if (wait > 0) await delay(wait);
    lastRequest.at = Date.now();
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(20000),
    });
    if (res.ok) return await res.json();
    lastStatus = res.status;
    if (res.status !== 429 || attempt === 3) break;
    const retryAfter = Number(res.headers.get("retry-after"));
    const backoff =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 15000)
        : 2000 * (attempt + 1);
    await delay(backoff);
  }
  throw new Error(`Miruro HTTP ${lastStatus}`);
}

function parseMap(text) {
  const ids = new Set();
  const regex = /^\s*(\d+)\s*:/gm;
  let m;
  while ((m = regex.exec(text)) !== null) ids.add(Number(m[1]));
  return ids;
}

async function checkId(item, lastRequest, episodesOnly) {
  try {
    const episodesData = await fetchJson(`${MIRURO_BASE}/episodes/${item.id}`, lastRequest);
    const providers = episodesData.providers || {};
    let episodeId = null;
    for (const provider of Object.values(providers)) {
      const subs = provider?.episodes?.sub || [];
      if (subs.length > 0 && subs[0]?.id) {
        episodeId = subs[0].id;
        break;
      }
    }
    if (!episodeId) return { ...item, ok: false, reason: "no_episodes" };

    if (!episodesOnly) {
      const streamData = await fetchJson(`${MIRURO_BASE}/${episodeId}`, lastRequest);
      const streams = Array.isArray(streamData.streams) ? streamData.streams : [];
      if (streams.length === 0) return { ...item, ok: false, reason: "no_streams" };
      return {
        ...item,
        ok: true,
        episodeId,
        streams: streams.length,
        sourceTitle: episodesData.mappings?.title || item.titles?.[0] || `Anime ${item.id}`,
      };
    }

    return {
      ...item,
      ok: true,
      episodeId,
      streams: 0,
      sourceTitle: episodesData.mappings?.title || item.titles?.[0] || `Anime ${item.id}`,
    };
  } catch (error) {
    return { ...item, ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const anilist = JSON.parse(fs.readFileSync(ANILIST_FILE, "utf8"));
  const existing = parseMap(fs.readFileSync(MAP_FILE, "utf8"));
  const missing = anilist.filter((item) => !existing.has(item.id));
  const targets = missing.slice(args.offset, args.offset + args.limit);
  const lastRequest = { at: 0, delay: args.delay };
  const results = [];

  for (let i = 0; i < targets.length; i++) {
    const item = targets[i];
    const result = await checkId(item, lastRequest, args.episodesOnly);
    results.push(result);
    process.stdout.write(
      `[${i + 1}/${targets.length}] id=${item.id} ${result.ok ? "OK" : "SKIP:" + result.reason}\n`
    );
  }

  const accepted = results.filter((r) => r.ok);
  const summary = {
    missingBefore: missing.length,
    checked: results.length,
    accepted: accepted.length,
    episodesOnly: args.episodesOnly,
    results: accepted.map((item) => ({
      id: item.id,
      value: `M|${item.id}|${item.sourceTitle}`,
      streams: item.streams,
    })),
  };
  fs.writeFileSync(OUT_FILE, JSON.stringify({ summary, results }, null, 2));
  console.log(
    `Selesai. Diperiksa: ${summary.checked}, diterima: ${summary.accepted}, sisa missing: ${missing.length - summary.accepted}.`
  );
  console.log("Report:", OUT_FILE);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
