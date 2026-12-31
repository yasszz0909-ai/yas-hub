#!/usr/bin/env node
/**
 * Audit cakupan animasi Yas Hub.
 *
 * Aturan main:
 *  - Setiap halaman (src/app/**.tsx) otomatis teranimasi oleh src/app/template.tsx.
 *  - Halaman yang merender daftar/kartu sendiri sebaiknya memakai kelas gerak
 *    (yh-reveal / yh-enter-item / yh-hover-lift / yh-press / yh-stagger / yh-shimmer).
 *
 * Jalankan: node scripts/motion-audit.mjs
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

const MOTION_CLASSES =
  /yh-(reveal|stagger|hover-lift|press|enter-item|shimmer|ambient-float|route-enter|pop|sheen|glow|dot-live)/;

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx|jsx)$/.test(entry)) out.push(full);
  }
  return out;
}

const files = walk(SRC);
const missing = [];
const covered = [];

for (const file of files) {
  const text = readFileSync(file, "utf8");
  if (MOTION_CLASSES.test(text)) covered.push(file);
  else missing.push(file);
}

const rel = (file) => relative(ROOT, file).split(sep).join("/");

const pages = missing.filter((file) => /src[\\/]app[\\/].*page\.tsx$/.test(file));

console.log(`Berkas .tsx: ${files.length}`);
console.log(`Sudah memakai kelas gerak: ${covered.length}`);
console.log(`Belum memakai kelas gerak: ${missing.length}`);
console.log(`Halaman (page.tsx) tanpa kelas gerak: ${pages.length} (tetap beranimasi lewat template.tsx)`);

if (process.argv.includes("--list")) {
  console.log("\n--- berkas tanpa kelas gerak ---");
  for (const file of missing) console.log(rel(file));
}

// Halaman yang merender daftar banyak item tapi tanpa kelas gerak = kandidat utama.
const risky = pages.filter((file) => {
  const text = readFileSync(file, "utf8");
  return /\.map\(/.test(text);
});

if (risky.length > 0) {
  console.log("\nKandidat perbaikan (halaman dengan .map tanpa kelas gerak):");
  for (const file of risky) console.log(`  - ${rel(file)}`);
}
