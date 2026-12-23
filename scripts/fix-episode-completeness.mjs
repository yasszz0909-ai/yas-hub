#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const REPORT_FILE = path.join(ROOT, "reports/audit-episode-completeness.json");
const OUT_FILE = path.join(ROOT, "reports/episode-completeness-fixed.json");

const TARGET_GAPS = new Set([
  "no_episodes",
  "no_stream_ep1",
  "fewer_than_anilist",
  "much_more_than_anilist",
  "fetch_error",
]);

function parseMap(text) {
  const entries = [];
  const regex = /^\s*(\d+)\s*:\s*"([^"]+)"\s*,?\s*$/gm;
  let m;
  while ((m = regex.exec(text)) !== null) entries.push({ id: Number(m[1]), value: m[2] });
  return entries;
}

async function main() {
  const text = fs.readFileSync(MAP_FILE, "utf8");
  const entries = parseMap(text);
  const audit = JSON.parse(fs.readFileSync(REPORT_FILE, "utf8"));
  const gapById = new Map(audit.results.map((r) => [r.id, r.gaps || []]));

  const toRemove = new Set();
  const details = [];
  for (const e of entries) {
    const gaps = gapById.get(e.id) || [];
    if (gaps.some((g) => TARGET_GAPS.has(g))) {
      toRemove.add(e.id);
      details.push({ id: e.id, gaps, value: e.value });
    }
  }

  const keptEntries = entries.filter((e) => !toRemove.has(e.id));
  const header = text.split("export const VERIFIED_SOURCE_MAP")[0];
  const lines = keptEntries.map((e) => `  ${e.id}: "${e.value}",`).join("\n");
  const newContent = `${header}export const VERIFIED_SOURCE_MAP: Record<number, string> = {\n${lines}\n};\n`;
  fs.writeFileSync(MAP_FILE, newContent);

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ total: entries.length, kept: keptEntries.length, removed: toRemove.size, details }, null, 2));
  console.log(`Selesai. Total: ${entries.length}, kept: ${keptEntries.length}, removed: ${toRemove.size}.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
