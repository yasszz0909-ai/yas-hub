/**
 * Bangun pustaka prompt AI Tools skala besar (target 100.000 prompt) ke
 * public/ai-tools/ sebagai chunk JSON yang dimuat on-demand oleh mini-app.
 *
 * Sumber:
 *  1. alphatrait/100000-ai-prompts-by-contentifyai  (13.067 prompt, tabel markdown)
 *  2. YouMind-OpenLab/awesome-nano-banana-pro-prompts (150 prompt, CC BY 4.0)
 *  3. andyyang/stable_diffusion_prompts_2m (CC0, 2 juta prompt gambar)
 *
 * Jalankan: node scripts/build-ai-tools-100k.mjs
 */
import { mkdir, rm, writeFile } from "node:fs/promises";

const TARGET_TOTAL = 100_000;
const CHUNK_SIZE = 5000;

const OUT_DIR = new URL("../public/ai-tools/", import.meta.url);
const CONTENTIFY_BASE =
  "https://raw.githubusercontent.com/alphatrait/100000-ai-prompts-by-contentifyai/main/prompts";
const NANO_URL =
  "https://raw.githubusercontent.com/YouMind-OpenLab/awesome-nano-banana-pro-prompts/main/README.md";
const SD_URL =
  "https://huggingface.co/datasets/andyyang/stable_diffusion_prompts_2m/resolve/main/sd_promts_2m.txt";

const NANO_SOURCE = "https://github.com/YouMind-OpenLab/awesome-nano-banana-pro-prompts";
const SD_SOURCE = "https://huggingface.co/datasets/andyyang/stable_diffusion_prompts_2m";

const CONTENTIFY_FILES = [
  ["agency", "Bisnis & Marketing", "Agensi"],
  ["assistant", "Produktivitas", "Asisten"],
  ["business", "Bisnis & Marketing", "Bisnis"],
  ["copywriting", "Menulis", "Copywriting"],
  ["hr", "Karier & HR", "HR"],
  ["marketing", "Bisnis & Marketing", "Marketing"],
  ["productivity", "Produktivitas", "Produktivitas"],
  ["real-estate", "Properti", "Properti"],
  ["sales", "Penjualan", "Penjualan"],
  ["startup", "Bisnis & Marketing", "Startup"],
  ["support", "Layanan Pelanggan", "Dukungan"],
  ["text-to-image", "Gambar & Desain", "Text-to-Image"],
  ["web-development", "Coding", "Web Development"],
];

const BLOCKLIST = [
  "nsfw", "nude", "naked", "porn", "hentai", "erotic", "penis", "vagina",
  "nipple", "boobs", "tits", "rape", "incest", "loli", "underage", "sex ",
  "blowjob", "cumshot", "orgasm", "fetish", "bdsm", "topless",
];

function blocked(text) {
  const lower = text.toLowerCase();
  return BLOCKLIST.some((word) => lower.includes(word));
}

function clean(text) {
  return String(text ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function excerpt(text, max = 150) {
  const value = text.replace(/\s+/g, " ").trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { "User-Agent": "yas-hub-bot" } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

function parseContentify(markdown) {
  const rows = [];
  for (const line of markdown.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) continue;
    const cells = trimmed.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 2) continue;
    const sub = cells[0];
    const prompt = clean(cells.slice(1).join(" | "));
    if (!sub || !prompt) continue;
    if (/^[-: ]+$/.test(sub) || /^[-: ]+$/.test(prompt)) continue;
    if (sub.toLowerCase() === "sub-category") continue;
    if (prompt.length < 25 || prompt.length > 4000) continue;
    rows.push({ sub, prompt });
  }
  return rows;
}

function parseNanoBanana(markdown) {
  const blocks = markdown.split(/^### No\. \d+: /m).slice(1);
  const out = [];
  for (const block of blocks) {
    const newline = block.indexOf("\n");
    if (newline < 0) continue;
    const heading = block.slice(0, newline).trim();
    const body = block.slice(newline);
    const fence = /```[a-zA-Z]*\n([\s\S]*?)```/.exec(body);
    if (!fence) continue;
    const prompt = fence[1].trim();
    if (prompt.length < 40) continue;
    const titleSlug = heading.split(" - ").slice(1).join(" - ").replace(/\s*Prompt\s*$/i, "").trim();
    out.push({ title: titleSlug || heading, prompt });
  }
  return out;
}

/** Baca baris dari stream sampai jumlah yang diminta (hemat bandwidth). */
async function readLinesFrom(url, count) {
  const response = await fetch(url, { headers: { "User-Agent": "yas-hub-bot" } });
  if (!response.ok || !response.body) throw new Error(`${response.status} ${url}`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const lines = [];
  let buffer = "";
  while (lines.length < count) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let index = buffer.indexOf("\n");
    while (index >= 0 && lines.length < count) {
      lines.push(buffer.slice(0, index).trim());
      buffer = buffer.slice(index + 1);
      index = buffer.indexOf("\n");
    }
  }
  try {
    await reader.cancel();
  } catch {
    /* stream sudah selesai */
  }
  return lines;
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const categories = new Map();
  const seen = new Set();
  let total = 0;

  function add(categoryKey, categoryLabel, source, title, prompt) {
    const marker = `${title}\u0000${prompt}`.toLowerCase();
    if (seen.has(marker)) return false;
    if (blocked(prompt) || blocked(title)) return false;
    seen.add(marker);
    if (!categories.has(categoryKey)) {
      categories.set(categoryKey, { key: categoryKey, label: categoryLabel, source, prompts: [] });
    }
    categories.get(categoryKey).prompts.push([title, prompt]);
    total += 1;
    return true;
  }

  // 1. Contentify (13 file kategori)
  for (const [file, categoryLabel, prefix] of CONTENTIFY_FILES) {
    let markdown;
    try {
      markdown = await fetchText(`${CONTENTIFY_BASE}/${file}.md`);
    } catch (error) {
      console.error(`lewati ${file}: ${error.message}`);
      continue;
    }
    const rows = parseContentify(markdown);
    let added = 0;
    for (const [index, row] of rows.entries()) {
      const title = `${prefix} · ${row.sub} #${index + 1}`;
      if (add(slugify(categoryLabel), categoryLabel, `https://github.com/alphatrait/100000-ai-prompts-by-contentifyai/blob/main/prompts/${file}.md`, title, row.prompt)) {
        added += 1;
      }
    }
    console.log(`contentify ${file}: ${added} prompt`);
  }

  // 2. Nano Banana Pro (README)
  try {
    const nano = parseNanoBanana(await fetchText(NANO_URL));
    let added = 0;
    for (const [index, row] of nano.entries()) {
      if (add("gambar-desain", "Gambar & Desain", NANO_SOURCE, row.title || `Nano Banana Pro #${index + 1}`, row.prompt)) {
        added += 1;
      }
    }
    console.log(`nano-banana: ${added} prompt`);
  } catch (error) {
    console.error(`lewati nano-banana: ${error.message}`);
  }

  // 3. Dataset CC0 Stable Diffusion prompts → isi sampai target
  const remaining = TARGET_TOTAL - total;
  if (remaining > 0) {
    const lines = await readLinesFrom(SD_URL, Math.ceil(remaining * 1.25));
    let added = 0;
    for (const line of lines) {
      if (added >= remaining) break;
      const prompt = clean(line);
      if (prompt.length < 25 || prompt.length > 1500) continue;
      if (blocked(prompt)) continue;
      const title = `Prompt Gambar #${(added + 1).toLocaleString("id-ID")}`;
      if (add("gambar-desain-komunitas", "Gambar & Desain (Komunitas)", SD_SOURCE, title, prompt)) added += 1;
    }
    console.log(`stable-diffusion (CC0): ${added} prompt`);
  }

  // Tulis chunk
  const indexCategories = [];
  let chunkCounter = 0;
  for (const category of categories.values()) {
    const files = [];
    for (let start = 0; start < category.prompts.length; start += CHUNK_SIZE) {
      const slice = category.prompts.slice(start, start + CHUNK_SIZE);
      chunkCounter += 1;
      const fileName = `p-${String(chunkCounter).padStart(3, "0")}.json`;
      await writeFile(
        new URL(fileName, OUT_DIR),
        JSON.stringify({ key: category.key, label: category.label, prompts: slice }),
        "utf8"
      );
      files.push(fileName);
    }
    indexCategories.push({
      key: category.key,
      label: category.label,
      source: category.source,
      count: category.prompts.length,
      files,
    });
  }

  const index = {
    total,
    generatedAt: new Date().toISOString(),
    chunkSize: CHUNK_SIZE,
    sources: [NANO_SOURCE, "https://github.com/alphatrait/100000-ai-prompts-by-contentifyai", SD_SOURCE],
    categories: indexCategories.sort((a, b) => b.count - a.count),
  };
  await writeFile(new URL("index.json", OUT_DIR), JSON.stringify(index), "utf8");
  console.log(`SELESAI: ${total.toLocaleString("id-ID")} prompt dalam ${chunkCounter} chunk → public/ai-tools/`);
}

await main();
