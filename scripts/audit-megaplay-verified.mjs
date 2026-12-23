#!/usr/bin/env node
/**
 * Audit perluasan VERIFIED_SOURCE_MAP dengan sumber MegaPlay (kode G).
 *
 * Script ini membaca reports/anilist-top-5000.json, lalu memeriksa ID AniList
 * yang belum ada di peta. Halaman embed MegaPlay untuk episode 1 sub dicek
 * dengan header Referer yang sama seperti saat iframe dimuat browser.
 *
 * Penggunaan:
 *   node scripts/audit-megaplay-verified.mjs [--limit N] [--offset N] [--concurrency N] [--delay MS]
 *
 * Hasil ditulis ke reports/megaplay-expansion.json.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ANILIST_FILE = path.join(ROOT, "reports/anilist-top-5000.json");
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const OUT_FILE = path.join(ROOT, "reports/megaplay-expansion.json");
const MEGAPLAY_BASE = "https://megaplay.buzz";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function parseArgs(argv) {
  const args = { limit: Infinity, offset: 0, concurrency: 4, delay: 0 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--limit") args.limit = Number(argv[++i]) || Infinity;
    else if (argv[i] === "--offset") args.offset = Number(argv[++i]) || 0;
    else if (argv[i] === "--concurrency") {
      args.concurrency = Math.max(1, Math.min(10, Number(argv[++i]) || 4));
    } else if (argv[i] === "--delay") {
      args.delay = Math.max(0, Number(argv[++i]) || 0);
    }
  }
  return args;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseMapIds(text) {
  const ids = new Set();
  const regex = /^\s*(\d+)\s*:/gm;
  let m;
  while ((m = regex.exec(text)) !== null) ids.add(Number(m[1]));
  return ids;
}

function sanitizeTitle(value) {
  return String(value || "")
    .replace(/[|"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchMegaPlay(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        Referer: `${MEGAPLAY_BASE}/`,
      },
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) return await res.text();
    if (res.status !== 429 || attempt === 2) {
      throw new Error(`MegaPlay HTTP ${res.status}`);
    }
    const retryAfter = Number(res.headers.get("retry-after"));
    const backoff =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 15000)
        : 1500 * (attempt + 1);
    await delay(backoff);
  }
  throw new Error("MegaPlay gagal");
}

async function checkItem(item) {
  const url = `${MEGAPLAY_BASE}/stream/ani/${item.id}/1/sub`;
  try {
    const html = await fetchMegaPlay(url);
    const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || "";
    const valid = /^File \d+ - MegaPlay$/i.test(title.trim());
    if (!valid) {
      return {
        id: item.id,
        titles: item.titles,
        ok: false,
        reason: `page:${title.trim() || "no-title"}`,
      };
    }
    return {
      id: item.id,
      titles: item.titles,
      ok: true,
      code: "G",
      url: String(item.id),
      sourceTitle: sanitizeTitle(item.titles?.[0] || `Anime ${item.id}`),
      embedUrl: url,
      embedTitle: title.trim(),
    };
  } catch (error) {
    return {
      id: item.id,
      titles: item.titles,
      ok: false,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const anilist = JSON.parse(fs.readFileSync(ANILIST_FILE, "utf8"));
  const existing = parseMapIds(fs.readFileSync(MAP_FILE, "utf8"));
  const missing = anilist.filter((item) => !existing.has(item.id));
  const targets = missing.slice(args.offset, args.offset + args.limit);
  const results = [];
  let index = 0;

  async function worker() {
    while (index < targets.length) {
      const i = index++;
      const item = targets[i];
      if (args.delay > 0) await delay(args.delay);
      const result = await checkItem(item);
      results.push(result);
      process.stdout.write(
        `[${results.length}/${targets.length}] id=${item.id} ${
          result.ok ? `OK ${result.embedTitle}` : `SKIP ${result.reason}`
        }\n`
      );
    }
  }

  await Promise.all(Array.from({ length: args.concurrency }, () => worker()));
  results.sort((a, b) => a.id - b.id);
  const accepted = results.filter((r) => r.ok);
  const summary = {
    source: "MegaPlay",
    code: "G",
    missingBefore: missing.length,
    checked: results.length,
    accepted: accepted.length,
    rejected: results.length - accepted.length,
    byCode: accepted.length > 0 ? { G: accepted.length } : {},
    results: accepted.map((item) => ({
      id: item.id,
      code: item.code,
      url: item.url,
      sourceTitle: item.sourceTitle,
      value: `G|${item.id}|${item.sourceTitle}`,
      embedUrl: item.embedUrl,
      embedTitle: item.embedTitle,
    })),
  };
  fs.writeFileSync(OUT_FILE, JSON.stringify({ summary, results }, null, 2));
  console.log(
    `\nSelesai. Diperiksa: ${summary.checked}, diterima: ${summary.accepted}, ditolak: ${summary.rejected}.`
  );
  console.log("Report:", OUT_FILE);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
