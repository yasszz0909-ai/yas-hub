#!/usr/bin/env node
/**
 * Audit perluasan VERIFIED_SOURCE_MAP dengan sumber AniPm (kode P).
 *
 * Script ini membaca reports/anilist-top-5000.json, lalu memeriksa ID AniList
 * yang belum ada di peta melalui endpoint lookup AniPm (batch 50 ID).
 *
 * Jika endpoint AniPm langsung mengembalikan 403 Cloudflare dari server,
 * script memakai jembatan baca r.jina.ai. Hasil tetap dicatat jujur sebagai
 * "available + embed URL" dari respons lookup.
 *
 * Penggunaan:
 *   node scripts/audit-anipm-verified.mjs [--delay MS] [--batch N] [--no-proxy]
 *
 * Hasil ditulis ke reports/anipm-expansion.json.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ANILIST_FILE = path.join(ROOT, "reports/anilist-top-5000.json");
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const OUT_FILE = path.join(ROOT, "reports/anipm-expansion.json");
const ANIPM_BASE = "https://ani.pm";
const JINA_PREFIX = "https://r.jina.ai/http://ani.pm";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function parseArgs(argv) {
  const args = { delay: 1200, batch: 50, noProxy: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--delay") args.delay = Math.max(0, Number(argv[++i]) || 1200);
    else if (argv[i] === "--batch") args.batch = Math.max(1, Math.min(50, Number(argv[++i]) || 50));
    else if (argv[i] === "--no-proxy") args.noProxy = true;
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

function extractJson(text) {
  const start = text.indexOf('{"data"');
  if (start < 0) return null;
  try {
    return JSON.parse(text.slice(start));
  } catch {
    // Coba potong dari kurung kurawal terakhir jika ada teks tambahan.
    const end = text.lastIndexOf("}");
    if (end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function fetchJsonWithRetry(url, headers) {
  const finalHeaders = headers ?? {
    "User-Agent": USER_AGENT,
    Accept: "application/json,text/plain;q=0.9,*/*;q=0.8",
  };
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, {
      headers: finalHeaders,
      redirect: "follow",
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) return { ok: true, status: res.status, text: await res.text() };
    if (res.status !== 429 || attempt === 3) {
      return { ok: false, status: res.status, text: await res.text() };
    }
    const retryAfter = Number(res.headers.get("retry-after"));
    const backoff =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 15000)
        : 2000 * (attempt + 1);
    await delay(backoff);
  }
  return { ok: false, status: 0, text: "" };
}

async function fetchLookup(ids, state, noProxy) {
  const query = ids.join(",");
  const directUrl = `${ANIPM_BASE}/api/partner/v1/lookup?anilist=${query}`;
  const proxyUrl = `${JINA_PREFIX}/api/partner/v1/lookup?anilist=${query}`;
  let mode = state.proxy ? "proxy" : "direct";
  let url = mode === "proxy" ? proxyUrl : directUrl;

  if (!noProxy) {
    let result = await fetchJsonWithRetry(url);
    const parsedDirect = result.ok ? extractJson(result.text) : null;
    if (parsedDirect) return { data: parsedDirect, mode: "direct" };
    if (result.status === 403) {
      state.proxy = true;
      mode = "proxy";
      url = proxyUrl;
    }
  }
  if (noProxy && mode === "proxy") {
    throw new Error("AniPm langsung diblokir dan --no-proxy dipakai");
  }
  // Jina menolak User-Agent browser dari server; untuk proxy pakai header kosong.
  const result = await fetchJsonWithRetry(url, mode === "proxy" ? {} : undefined);
  if (!result.ok) throw new Error(`AniPm ${mode} HTTP ${result.status}`);
  const parsed = extractJson(result.text);
  if (!parsed) throw new Error(`AniPm ${mode}: respons bukan JSON`);
  return { data: parsed, mode };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const anilist = JSON.parse(fs.readFileSync(ANILIST_FILE, "utf8"));
  const existing = parseMapIds(fs.readFileSync(MAP_FILE, "utf8"));
  const missing = anilist.filter((item) => !existing.has(item.id));
  const byId = new Map(anilist.map((item) => [item.id, item]));
  const targets = missing.map((item) => item.id);
  const results = [];
  const state = { proxy: false };
  let modeUsed = "direct";

  for (let offset = 0; offset < targets.length; offset += args.batch) {
    const batch = targets.slice(offset, offset + args.batch);
    try {
      if (offset > 0 && args.delay > 0) await delay(args.delay);
      const { data, mode } = await fetchLookup(batch, state, args.noProxy);
      modeUsed = mode;
      const items = Array.isArray(data?.data) ? data.data : [];
      const seen = new Set();
      for (const entry of items) {
        const id = Number(entry?.anilistId ?? entry?.query?.anilist);
        if (!Number.isInteger(id) || !batch.includes(id) || seen.has(id)) continue;
        seen.add(id);
        const item = byId.get(id);
        const total = Number(entry?.episodes?.total ?? 0);
        const sub = Number(entry?.episodes?.sub ?? 0);
        const available =
          entry?.available === true &&
          Boolean(entry?.embed) &&
          (total > 0 || sub > 0);
        if (!available) {
          results.push({
            id,
            titles: item?.titles,
            ok: false,
            reason: "not_available",
          });
          continue;
        }
        results.push({
          id,
          titles: item?.titles,
          ok: true,
          code: "P",
          url: String(id),
          sourceTitle: sanitizeTitle(entry.title || item?.titles?.[0] || `Anime ${id}`),
          episodes: entry.episodes,
          embed: entry.embed,
        });
      }
      for (const id of batch) {
        if (!seen.has(id)) {
          results.push({ id, titles: byId.get(id)?.titles, ok: false, reason: "not_returned" });
        }
      }
      process.stdout.write(
        `[${Math.min(offset + batch.length, targets.length)}/${targets.length}] batch=${batch.length} mode=${mode} accepted=${items.filter((x) => x?.available).length}\n`
      );
    } catch (error) {
      for (const id of batch) {
        results.push({
          id,
          titles: byId.get(id)?.titles,
          ok: false,
          reason: error instanceof Error ? error.message : String(error),
        });
      }
      process.stdout.write(
        `[${Math.min(offset + batch.length, targets.length)}/${targets.length}] batch=${batch.length} ERROR ${error instanceof Error ? error.message : error}\n`
      );
    }
  }

  results.sort((a, b) => a.id - b.id);
  const accepted = results.filter((r) => r.ok);
  const summary = {
    source: "AniPm",
    code: "P",
    method: modeUsed === "proxy" ? "lookup via r.jina.ai (direct diblokir Cloudflare)" : "lookup langsung",
    missingBefore: missing.length,
    checked: results.length,
    accepted: accepted.length,
    rejected: results.length - accepted.length,
    byCode: accepted.length > 0 ? { P: accepted.length } : {},
    results: accepted.map((item) => ({
      id: item.id,
      code: item.code,
      url: item.url,
      sourceTitle: item.sourceTitle,
      value: `P|${item.id}|${item.sourceTitle}`,
      episodes: item.episodes,
      embed: item.embed,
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
