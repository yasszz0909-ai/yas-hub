/**
 * Validasi peta sumber terverifikasi (src/lib/anime-stream/verified-sources.ts).
 *
 * Aturan:
 * - Setiap nilai berformat "<kode>|<url>|<judul>", dengan kode O/S/N/M/P/G.
 * - Satu URL hanya boleh dipakai satu ID AniList. Bila satu halaman sumber
 *   memang dipakai beberapa ID (mis. satu halaman memuat beberapa musim),
 *   setiap nilai wajib memakai penanda bagian keempat: "|shared".
 *
 * Jalankan: node scripts/validate-verified-sources.mjs
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SOURCE_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "lib",
  "anime-stream",
  "verified-sources.ts"
);

export const VALID_CODES = ["O", "S", "N", "M", "P", "G"];

export function parseVerifiedSourceEntries(text) {
  const entries = [];
  const regex = /^\s*(\d+):\s*"([^"]*)",?\s*$/gm;
  let match;
  while ((match = regex.exec(text)) !== null) {
    entries.push({ id: Number(match[1]), value: match[2] });
  }
  return entries;
}

/** Kembalikan daftar masalah; kosong berarti peta sehat. */
export function validateVerifiedSourceText(text) {
  const problems = [];
  const entries = parseVerifiedSourceEntries(text);
  if (entries.length === 0) {
    problems.push("Peta sumber kosong atau formatnya tidak terbaca.");
    return problems;
  }

  const urlUsers = new Map();
  for (const entry of entries) {
    const parts = entry.value.split("|");
    if (parts.length < 3) {
      problems.push(`ID ${entry.id}: nilai harus "<kode>|<url>|<judul>".`);
      continue;
    }
    const [code, url, title, ...rest] = parts;
    if (!VALID_CODES.includes(code)) {
      problems.push(`ID ${entry.id}: kode sumber "${code}" tidak dikenal.`);
    }
    if (!url.trim()) {
      problems.push(`ID ${entry.id}: URL kosong.`);
    }
    if (!title.trim()) {
      problems.push(`ID ${entry.id}: judul kosong.`);
    }
    const shared = rest.includes("shared");
    const users = urlUsers.get(url) ?? [];
    users.push({ id: entry.id, shared });
    urlUsers.set(url, users);
  }

  for (const [url, users] of urlUsers) {
    if (users.length < 2) continue;
    const unmarked = users.filter((user) => !user.shared).map((user) => user.id);
    if (unmarked.length > 0) {
      problems.push(
        `URL dipakai ${users.length} ID tanpa penanda shared: ${url} (ID ${users
          .map((user) => user.id)
          .join(", ")})`
      );
    }
  }

  return problems;
}

if (process.argv[1] && process.argv[1].endsWith("validate-verified-sources.mjs")) {
  const text = readFileSync(SOURCE_PATH, "utf8");
  const problems = validateVerifiedSourceText(text);
  const count = parseVerifiedSourceEntries(text).length;
  if (problems.length > 0) {
    console.error(`Peta sumber bermasalah (${problems.length}):`);
    for (const problem of problems.slice(0, 50)) console.error(`- ${problem}`);
    process.exit(1);
  }
  console.log(`Peta sumber sehat: ${count} entri, tidak ada URL dipakai ganda tanpa penanda shared.`);
}
