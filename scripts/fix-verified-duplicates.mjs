#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MAP_FILE = path.join(ROOT, "src/lib/anime-stream/verified-sources.ts");
const REPORT_FILE = path.join(ROOT, "reports/audit-verified-full.json");
const OUT_FILE = path.join(ROOT, "reports/verified-duplicates-fixed.json");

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
  const scoreById = new Map(audit.results.map((r) => [r.id, r.score]));

  const groups = new Map();
  for (const e of entries) {
    const url = e.value.split("|")[1];
    if (!groups.has(url)) groups.set(url, []);
    groups.get(url).push(e);
  }

  const toRemove = new Set();
  const details = [];
  for (const [url, list] of groups) {
    if (list.length <= 1) continue;
    // keep entry with highest audit score
    let keep = list[0];
    for (const e of list) {
      if ((scoreById.get(e.id) ?? 0) > (scoreById.get(keep.id) ?? 0)) keep = e;
    }
    for (const e of list) {
      if (e.id !== keep.id) {
        toRemove.add(e.id);
        details.push({ url, removedId: e.id, keptId: keep.id, removedScore: scoreById.get(e.id), keptScore: scoreById.get(keep.id) });
      }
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
