#!/usr/bin/env node
/**
 * Periksa ukuran bundel klien setelah `next build`.
 * Gagalkan pipeline bila total ukuran melewati batas.
 *
 * Pemakaian: node scripts/check-bundle-size.mjs [limitMB]
 * Default batas: 20 MB (dapat diubah lewat env BUNDLE_LIMIT_MB).
 */
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const limitMb = Number(process.argv[2] || process.env.BUNDLE_LIMIT_MB || 20);
const root = join(process.cwd(), ".next", "static");

function totalSize(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) total += totalSize(path);
    else if (/\.(js|css)$/.test(entry.name)) total += statSync(path).size;
  }
  return total;
}

let bytes = 0;
try {
  bytes = totalSize(root);
} catch {
  console.error(`Tidak menemukan ${root}. Jalankan "npm run build" lebih dulu.`);
  process.exit(1);
}

const mb = bytes / (1024 * 1024);
console.log(`Ukuran bundel klien: ${mb.toFixed(2)} MB (batas ${limitMb} MB)`);

if (mb > limitMb) {
  console.error(`Bundel melewati batas ${limitMb} MB.`);
  process.exit(1);
}
