#!/usr/bin/env node
/**
 * Gabungkan hasil audit perluasan ke VERIFIED_SOURCE_MAP dan sinkronkan
 * RESOLVER_VERIFIED_IDS di katalog AnimeHub.
 *
 * Penggunaan:
 *   node scripts/apply-expansion-verified.mjs
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const CATALOG_FILE = path.join(ROOT, "src/mini-apps/anime-hub/catalog/streaming-sources.ts");
const AUDIT_FILE = path.join(ROOT, "reports/expansion-audit.json");
const REPORT_FILE = path.join(ROOT, "reports/expansion-applied.json");

function parseMap(text) {
  const entries = [];
  const regex = /^\s*(\d+)\s*:\s*"([^"]+)"\s*,?\s*$/gm;
  let m;
  while ((m = regex.exec(text)) !== null) entries.push({ id: Number(m[1]), value: m[2] });
  return entries;
}

function main() {
  const reportArg = process.argv[2];
  const reportFile = reportArg ? path.resolve(ROOT, reportArg) : AUDIT_FILE;
  const mapText = fs.readFileSync(MAP_FILE, "utf8");
  const existing = parseMap(mapText);
  const audit = JSON.parse(fs.readFileSync(reportFile, "utf8"));
  const accepted = (audit.results || []).filter(
    (item) => item.ok && item.code && item.url && item.sourceTitle
  );

  const byId = new Map(existing.map((entry) => [entry.id, entry]));
  const usedUrls = new Set(existing.map((entry) => entry.value.split("|")[1]));
  let added = 0;
  const addedDetails = [];

  for (const item of accepted.sort((a, b) => a.id - b.id)) {
    if (!Number.isInteger(item.id) || item.id <= 0) continue;
    if (byId.has(item.id)) continue;
    const value = `${item.code}|${item.url}|${item.sourceTitle}`;
    const url = value.split("|")[1];
    if (usedUrls.has(url)) continue;
    byId.set(item.id, { id: item.id, value });
    usedUrls.add(url);
    added++;
    addedDetails.push({ id: item.id, value, sourceEpisodes: item.sourceEpisodes, streamDirect: item.streamDirect });
  }

  for (const item of audit.summary?.results || []) {
    if (!Number.isInteger(item.id) || item.id <= 0) continue;
    if (byId.has(item.id)) continue;
    const value = typeof item.value === "string" ? item.value : "";
    const url = value.split("|")[1];
    if (!value || !url || usedUrls.has(url)) continue;
    byId.set(item.id, { id: item.id, value });
    usedUrls.add(url);
    added++;
    addedDetails.push({ id: item.id, value, sourceEpisodes: 1, streamDirect: item.streams > 0 ? 1 : 0 });
  }

  const merged = Array.from(byId.values()).sort((a, b) => a.id - b.id);
  const header = `/**
 * Peta ID anime AniList -> halaman sumber yang sudah diverifikasi
 * mengembalikan stream (episode 1). Hanya dipakai di server oleh resolver
 * agar judul terverifikasi selalu diarahkan ke sumber yang benar.
 * Format nilai: "<kode sumber>|<URL halaman anime atau ID AniList>|<judul sumber>".
 * Kode: O = Otakudesu, S = Samehadaku, N = Nimegami, M = Miruro,
 * P = AniPm (embed; jika API ani.pm diblokir Cloudflare, episode diambil
 * dari AniList), G = MegaPlay.
 */

`;
  const lines = merged.map((entry) => `  ${entry.id}: "${entry.value}",`).join("\n");
  fs.writeFileSync(
    MAP_FILE,
    `${header}export const VERIFIED_SOURCE_MAP: Record<number, string> = {\n${lines}\n};\n`
  );

  const catalogText = fs.readFileSync(CATALOG_FILE, "utf8");
  const ids = merged.map((entry) => entry.id);
  const formatted = `export const RESOLVER_VERIFIED_IDS = [\n  ${ids.join(", ")},\n] as const;`;
  const pattern = /export const RESOLVER_VERIFIED_IDS = \[[\s\S]*?\] as const;/;
  if (!pattern.test(catalogText)) {
    throw new Error("RESOLVER_VERIFIED_IDS tidak ditemukan di streaming-sources.ts");
  }
  fs.writeFileSync(CATALOG_FILE, catalogText.replace(pattern, formatted));

  const report = {
    previous: existing.length,
    added,
    total: merged.length,
    details: addedDetails,
  };
  fs.writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));
  console.log(`Selesai. Sebelum: ${existing.length}, ditambah: ${added}, total: ${merged.length}.`);
}

main();
