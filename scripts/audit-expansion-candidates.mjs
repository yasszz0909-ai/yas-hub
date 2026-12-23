#!/usr/bin/env node
/**
 * Audit kandidat perluasan VERIFIED_SOURCE_MAP.
 *
 * Membaca reports/expansion-candidates.json, mengambil halaman sumber, lalu
 * memeriksa bahwa minimal episode 1 memiliki stream. Hasil yang lolos ditulis
 * ke reports/expansion-audit.json.
 *
 * Penggunaan:
 *   node scripts/audit-expansion-candidates.mjs [--concurrency N] [--limit N]
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CANDIDATE_FILE = path.join(ROOT, "reports/expansion-candidates.json");
const OUT_FILE = path.join(ROOT, "reports/expansion-audit.json");
const TIMEOUT_MS = 15000;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function parseArgs(argv) {
  const args = { concurrency: 6, limit: Infinity };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--concurrency") args.concurrency = Math.max(1, Number(argv[++i]) || 6);
    else if (argv[i] === "--limit") args.limit = Number(argv[++i]) || Infinity;
  }
  return args;
}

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

async function auditCandidate(item) {
  const baseUrl = new URL(item.url).origin;
  let sourceEpisodes = 0;
  let streamParsed = 0;
  let streamDirect = 0;
  let fetchError = null;

  try {
    if (item.code === "O") {
      const slugMatch = item.url.match(/\/anime\/([^/]+)/);
      const slug = slugMatch ? decodeURIComponent(slugMatch[1]) : "";
      const html = await fetchText(item.url);
      sourceEpisodes = countOtakudesuEpisodes(html);
      const epHtml = await fetchText(`${baseUrl}/anime/${slug}/ep-1`);
      const embeds = (epHtml.match(/\/e\/v1\./g) || []).length;
      streamParsed = embeds;
      streamDirect = embeds;
    } else if (item.code === "S") {
      const html = await fetchText(item.url);
      sourceEpisodes = countSamehadakuEpisodes(html);
      const found = new Map();
      const regex = /href="(https?:\/\/[^"/]+\/(?!batch\/)[^"]*-episode-(\d+)[^"/]*\/?)"/gi;
      let m;
      while ((m = regex.exec(html)) !== null) {
        const url = m[1];
        const episode = Number(m[2]);
        if (!Number.isInteger(episode) || episode <= 0 || url.includes("/batch/")) continue;
        if (!found.has(episode)) found.set(episode, url);
      }
      let ep1Url = found.get(1);
      if (!ep1Url && found.size > 0) {
        const first = found.entries().next().value;
        const template = first[1].replace(/-episode-\d+/, "-episode-__EP__");
        ep1Url = template.replace("__EP__", "1");
      }
      if (ep1Url) {
        const epHtml = await fetchText(ep1Url);
        const mp4 = (epHtml.match(/https?:\/\/[^"'&\s<>]+\.mp4(?:\?[^"'&\s<>]*)?/gi) || []).length;
        const iframe = (epHtml.match(/<iframe[^>]+src="([^"]+)"/gi) || []).length;
        streamParsed = mp4 + iframe;
        streamDirect = mp4;
      }
    } else if (item.code === "N") {
      const html = await fetchText(item.url, 20000);
      sourceEpisodes = countNimegamiEpisodes(html);
      const regex = /streaming\/(movie_\d+|\d+)\/(\d+p)\/([a-z0-9]+)\//gi;
      const candidates = [];
      let m;
      while ((m = regex.exec(html)) !== null) {
        const rawEpisode = m[1].toLowerCase();
        const episode = rawEpisode.startsWith("movie") ? 1 : Number(rawEpisode);
        if (episode !== 1) continue;
        const prefix = new URL(item.url).pathname.replace(/\/+$/, "");
        candidates.push(`${baseUrl}${prefix}/streaming/${m[1]}/${m[2]}/${m[3]}/`);
      }
      if (candidates.length > 0) {
        const streamPage = await fetchText(candidates[0], 15000);
        const dataSrc = streamPage.match(/data-src="([^"]+)"/i);
        if (dataSrc) {
          const directUrl = dataSrc[1].replace(/&amp;/g, "&");
          const host = new URL(directUrl).hostname;
          const isDirect = /(^|\.)berkasdrive\.com$/i.test(host);
          streamParsed = 1;
          streamDirect = isDirect ? 1 : 0;
        }
      }
    } else {
      fetchError = `unknown code ${item.code}`;
    }
  } catch (error) {
    fetchError = error instanceof Error ? error.message : String(error);
  }

  const ok = !fetchError && sourceEpisodes > 0 && streamParsed > 0;
  return {
    ...item,
    sourceEpisodes,
    streamParsed,
    streamDirect,
    ok,
    fetchError,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const input = JSON.parse(fs.readFileSync(CANDIDATE_FILE, "utf8"));
  const items = Array.isArray(input.items) ? input.items.slice(0, args.limit) : [];
  const results = [];
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const i = index++;
      const item = items[i];
      const result = await auditCandidate(item);
      results.push(result);
      process.stdout.write(
        `[${results.length}/${items.length}] id=${item.id} code=${item.code} ep=${result.sourceEpisodes} stream=${result.streamParsed}/${result.streamDirect} ${result.ok ? "OK" : "SKIP"}\n`
      );
    }
  }

  await Promise.all(Array.from({ length: args.concurrency }, () => worker()));

  results.sort((a, b) => a.id - b.id);
  const accepted = results.filter((r) => r.ok);
  const summary = {
    total: results.length,
    accepted: accepted.length,
    rejected: results.length - accepted.length,
    byCode: accepted.reduce((acc, r) => {
      acc[r.code] = (acc[r.code] || 0) + 1;
      return acc;
    }, {}),
    directStream: accepted.filter((r) => r.streamDirect > 0).length,
    embedOnly: accepted.filter((r) => r.streamParsed > 0 && r.streamDirect === 0).length,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ summary, results }, null, 2));
  console.log(`\nSelesai. Total: ${summary.total}, accepted: ${summary.accepted}, rejected: ${summary.rejected}.`);
  console.log("By code:", JSON.stringify(summary.byCode));
  console.log("Report:", OUT_FILE);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
