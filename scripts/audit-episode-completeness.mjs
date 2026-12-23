#!/usr/bin/env node
/**
 * Audit kelengkapan episode untuk VERIFIED_SOURCE_MAP.
 *
 * Untuk setiap entri:
 * - ambil jumlah episode dari halaman sumber
 * - ambil jumlah stream episode 1
 * - bandingkan dengan jumlah episode AniList (jika tersedia)
 *
 * Output: reports/audit-episode-completeness.json
 *
 * Penggunaan:
 *   node scripts/audit-episode-completeness.mjs [--limit N] [--offset N] [--concurrency N] [--ids 1,2,3]
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const OUT_FILE = path.join(ROOT, "reports/audit-episode-completeness.json");

const ANILIST_URL = "https://graphql.anilist.co";
const TIMEOUT_MS = 12000;
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function parseArgs(argv) {
  const args = { limit: Infinity, offset: 0, ids: null, concurrency: 4 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--limit") args.limit = Number(argv[++i]);
    else if (a === "--offset") args.offset = Number(argv[++i]);
    else if (a === "--ids") args.ids = argv[++i].split(",").map((x) => Number(x.trim())).filter(Number.isFinite);
    else if (a === "--concurrency") args.concurrency = Math.max(1, Number(argv[++i]) || 4);
  }
  return args;
}

function parseMap(text) {
  const entries = [];
  const regex = /^\s*(\d+)\s*:\s*"([^"]+)"\s*,?\s*$/gm;
  let m;
  while ((m = regex.exec(text)) !== null) entries.push({ id: Number(m[1]), value: m[2] });
  return entries;
}

function originOf(url) { try { return new URL(url).origin; } catch { return ""; } }

async function fetchText(url, timeoutMs = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/json;q=0.9,*/*;q=0.8" },
      redirect: "follow",
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAniListEpisodes(ids) {
  const query = `query ($ids: [Int]) { Page(perPage: ${ids.length}) { media(id_in: $ids) { id episodes } } }`;
  const res = await fetch(ANILIST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: { ids } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const map = new Map();
  for (const media of json?.data?.Page?.media ?? []) {
    map.set(media.id, typeof media.episodes === "number" ? media.episodes : null);
  }
  return map;
}

function titleFromUrl(url) {
  try {
    const parsed = new URL(url);
    const slug = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() ?? "");
    return slug.replace(/-sub-indo.*$/i, "").replace(/-bd$/i, "").replace(/-/g, " ").replace(/\s+/g, " ").trim();
  } catch { return ""; }
}

function countOtakudesuEpisodes(html) {
  const totalMatch = html.match(/\\"episodes\\"\s*:\s*(\d+)/) || html.match(/"episodes"\s*:\s*(\d+)/);
  const total = totalMatch ? Number(totalMatch[1]) : 0;
  if (Number.isInteger(total) && total > 0 && total <= 5000) return total;
  const numbers = new Set();
  const regex = /\/anime\/[a-z0-9-]+\/ep-(\d+)/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const num = Number(m[1]);
    if (Number.isInteger(num) && num > 0) numbers.add(num);
  }
  return numbers.size > 0 ? Math.max(...numbers) : 0;
}

async function otakudesuEp1Streams(baseUrl, slug) {
  try {
    const html = await fetchText(`${baseUrl}/anime/${slug}/ep-1`);
    const embedCount = (html.match(/\/e\/v1\./g) || []).length;
    return { parsed: embedCount, direct: embedCount };
  } catch {
    return { parsed: 0, direct: 0 };
  }
}

function countSamehadakuEpisodes(html) {
  const found = new Map();
  const regex = /href="(https?:\/\/[^"/]+\/(?!batch\/)[^"]*-episode-(\d+)[^"/]*\/?)"/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const url = m[1];
    const episode = Number(m[2]);
    if (!Number.isInteger(episode) || episode <= 0) continue;
    if (url.includes("/batch/")) continue;
    if (!found.has(episode)) found.set(episode, url);
  }
  if (found.size === 0) return 0;
  const maxEpisode = Math.max(...found.keys());
  if (maxEpisode > found.size && maxEpisode <= 5000) return maxEpisode;
  return found.size;
}

async function samehadakuEp1Streams(animeUrl) {
  // cari url episode 1
  try {
    const html = await fetchText(animeUrl);
    const found = new Map();
    const regex = /href="(https?:\/\/[^"/]+\/(?!batch\/)[^"]*-episode-(\d+)[^"/]*\/?)"/gi;
    let m;
    while ((m = regex.exec(html)) !== null) {
      const url = m[1];
      const episode = Number(m[2]);
      if (!Number.isInteger(episode) || episode <= 0) continue;
      if (url.includes("/batch/")) continue;
      if (!found.has(episode)) found.set(episode, url);
    }
    let ep1Url = found.get(1);
    if (!ep1Url && found.size > 0) {
      const first = found.entries().next().value;
      const template = first[1].replace(/-episode-\d+/, "-episode-__EP__");
      ep1Url = template.replace("__EP__", "1");
    }
    if (!ep1Url) return { parsed: 0, direct: 0 };
    const epHtml = await fetchText(ep1Url);
    const mp4 = (epHtml.match(/https?:\/\/[^"'&\s<>]+\.mp4(?:\?[^"'&\s<>]*)?/gi) || []).length;
    const iframe = (epHtml.match(/<iframe[^>]+src="([^"]+)"/gi) || []).length;
    return { parsed: mp4 + iframe, direct: mp4 };
  } catch {
    return { parsed: 0, direct: 0 };
  }
}

function countNimegamiEpisodes(html) {
  const best = new Map();
  const regex = /streaming\/(movie_\d+|\d+)\/(\d+p)\/([a-z0-9]+)\//gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const rawEpisode = m[1].toLowerCase();
    const episode = rawEpisode.startsWith("movie") ? 1 : Number(rawEpisode);
    if (!Number.isInteger(episode) || episode <= 0) continue;
    const quality = m[2].toLowerCase();
    const rank = { "1080p": 3, "720p": 4, "480p": 2, "360p": 1 }[quality] ?? 0;
    const current = best.get(episode);
    if (!current || rank > current.rank) best.set(episode, { rank });
  }
  if (best.size === 0) return 0;
  return Math.max(...best.keys());
}

async function nimegamiEp1Streams(pageUrl) {
  try {
    const html = await fetchText(pageUrl, 20000);
    const regex = /streaming\/(movie_\d+|\d+)\/(\d+p)\/([a-z0-9]+)\//gi;
    const candidates = [];
    let m;
    while ((m = regex.exec(html)) !== null) {
      const rawEpisode = m[1].toLowerCase();
      const episode = rawEpisode.startsWith("movie") ? 1 : Number(rawEpisode);
      if (episode !== 1) continue;
      const origin = new URL(pageUrl).origin;
      const prefix = new URL(pageUrl).pathname.replace(/\/+$/, "");
      candidates.push(`${origin}${prefix}/streaming/${m[1]}/${m[2]}/${m[3]}/`);
    }
    if (candidates.length === 0) return { parsed: 0, direct: 0 };
    const streamPage = await fetchText(candidates[0], 15000);
    const dataSrc = streamPage.match(/data-src="([^"]+)"/i);
    if (!dataSrc) return { parsed: 0, direct: 0 };
    const directUrl = dataSrc[1].replace(/&amp;/g, "&");
    const host = new URL(directUrl).hostname;
    const isDirect = /(^|\.)berkasdrive\.com$/i.test(host);
    return { parsed: 1, direct: isDirect ? 1 : 0 };
  } catch {
    return { parsed: 0, direct: 0 };
  }
}

async function auditEntry(entry, aniEpisodes) {
  const parts = entry.value.split("|");
  const code = parts[0];
  const url = parts[1];
  const storedTitle = parts[2]?.trim();
  const sourceTitle = storedTitle || titleFromUrl(url);
  const baseUrl = originOf(url);
  const anilistEpisodes = aniEpisodes.get(entry.id) ?? null;

  let sourceEpisodes = 0;
  let streamInfo = { parsed: 0, direct: 0 };
  let fetchError = null;
  try {
    if (code === "O") {
      const slugMatch = url.match(/\/anime\/([^/]+)/);
      const slug = slugMatch ? decodeURIComponent(slugMatch[1]) : "";
      const html = await fetchText(url);
      sourceEpisodes = countOtakudesuEpisodes(html);
      streamInfo = await otakudesuEp1Streams(baseUrl, slug);
    } else if (code === "S") {
      const html = await fetchText(url);
      sourceEpisodes = countSamehadakuEpisodes(html);
      streamInfo = await samehadakuEp1Streams(url);
    } else if (code === "N") {
      const html = await fetchText(url, 20000);
      sourceEpisodes = countNimegamiEpisodes(html);
      streamInfo = await nimegamiEp1Streams(url);
    } else {
      fetchError = `unknown code ${code}`;
    }
  } catch (e) {
    fetchError = e instanceof Error ? e.message : String(e);
  }

  const gaps = [];
  if (fetchError) gaps.push("fetch_error");
  if (sourceEpisodes <= 0) gaps.push("no_episodes");
  if (streamInfo.parsed <= 0) gaps.push("no_stream_ep1");
  if (streamInfo.direct <= 0 && streamInfo.parsed > 0) gaps.push("no_direct_stream");
  if (anilistEpisodes && anilistEpisodes > 0 && sourceEpisodes > 0 && sourceEpisodes < anilistEpisodes) {
    gaps.push("fewer_than_anilist");
  }
  if (anilistEpisodes && anilistEpisodes > 0 && sourceEpisodes > anilistEpisodes * 3 + 5) {
    gaps.push("much_more_than_anilist");
  }

  return {
    id: entry.id,
    code,
    url,
    sourceTitle,
    anilistEpisodes,
    sourceEpisodes,
    streamParsed: streamInfo.parsed,
    streamDirect: streamInfo.direct,
    gaps,
    ok: gaps.length === 0,
    fetchError,
  };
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

  // fetch AniList episodes
  const aniEpisodes = new Map();
  const ids = entries.map((e) => e.id);
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    try {
      const fetched = await fetchAniListEpisodes(batch);
      for (const [id, ep] of fetched) aniEpisodes.set(id, ep);
    } catch (e) {
      console.error(`AniList batch ${i} gagal:`, e instanceof Error ? e.message : e);
    }
    await sleep(500);
  }

  const results = [];
  // concurrency pool
  let index = 0;
  async function worker() {
    while (index < entries.length) {
      const i = index++;
      const entry = entries[i];
      const res = await auditEntry(entry, aniEpisodes);
      results.push(res);
      process.stdout.write(`[${results.length}/${entries.length}] id=${entry.id} code=${res.code} srcEp=${res.sourceEpisodes} aniEp=${res.anilistEpisodes ?? "?"} streams=${res.streamParsed} ${res.ok ? "OK" : "GAP:" + res.gaps.join(",")}\\n`);
    }
  }
  const workers = Array.from({ length: args.concurrency }, () => worker());
  await Promise.all(workers);

  const summary = {
    total: results.length,
    ok: results.filter((r) => r.ok).length,
    gaps: results.filter((r) => !r.ok).length,
    byGap: {},
  };
  for (const r of results) {
    for (const g of r.gaps) summary.byGap[g] = (summary.byGap[g] ?? 0) + 1;
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ summary, results }, null, 2));
  console.log(`\\nSelesai. Total: ${summary.total}, OK: ${summary.ok}, Gaps: ${summary.gaps}.`);
  console.log("By gap:", JSON.stringify(summary.byGap));
  console.log("Laporan:", OUT_FILE);
}

main().catch((e) => { console.error(e); process.exit(1); });
