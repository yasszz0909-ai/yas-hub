/**
 * Bangun ulang pustaka prompt AI Tools dari dua sumber komunitas:
 *  1. YouMind-OpenLab/awesome-nano-banana-pro-prompts (CC BY 4.0)
 *  2. alphatrait/100000-ai-prompts-by-contentifyai
 *
 * Jalankan: node scripts/build-ai-tools-prompts.mjs
 * Hasil: src/mini-apps/ai-tools/prompts-library.ts
 */
import { writeFile } from "node:fs/promises";

const NANO_URL =
  "https://raw.githubusercontent.com/YouMind-OpenLab/awesome-nano-banana-pro-prompts/main/README.md";
const CONTENTIFY_BASE =
  "https://raw.githubusercontent.com/alphatrait/100000-ai-prompts-by-contentifyai/main/prompts";
const NANO_PICK = 48;
const CONTENTIFY_PER_FILE = 6;

const CONTENTIFY_FILES = [
  ["agency", "Bisnis & Marketing"],
  ["assistant", "Produktivitas"],
  ["business", "Bisnis & Marketing"],
  ["copywriting", "Menulis"],
  ["hr", "Karier & HR"],
  ["marketing", "Bisnis & Marketing"],
  ["productivity", "Produktivitas"],
  ["real-estate", "Properti"],
  ["sales", "Penjualan"],
  ["startup", "Bisnis & Marketing"],
  ["support", "Layanan Pelanggan"],
  ["text-to-image", "Gambar & Desain"],
  ["web-development", "Coding"],
];

function clean(text) {
  return String(text ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function excerpt(text, max = 130) {
  const value = clean(text).replace(/^A prompt (for|to) /i, "");
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { "User-Agent": "yas-hub-bot" } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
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
    if (!prompt || prompt.length < 40) continue;

    const description =
      /####\s*📖 Description\s*\n+([\s\S]*?)\n+(?=```|####)/.exec(body)?.[1] ?? heading;
    const source = /\*\*Source:\*\*\s*\[[^\]]*\]\((https?:\/\/[^)]+)\)/.exec(body)?.[1] ?? null;
    const author = /\*\*Author:\*\*\s*\[([^\]]+)\]/.exec(body)?.[1] ?? null;
    const titleSlug = heading.split(" - ").slice(1).join(" - ").replace(/\s*Prompt\s*$/i, "").trim();
    out.push({
      title: titleSlug || heading,
      use: excerpt(description),
      prompt,
      sourceUrl: source,
      sourceLabel: author ? `Nano Banana Pro · ${author}` : "Nano Banana Pro",
    });
  }
  return out;
}

function parseContentify(markdown) {
  const rows = [];
  for (const line of markdown.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) continue;
    const cells = trimmed.split("|").slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 2) continue;
    const sub = cells[0];
    const prompt = cells.slice(1).join(" | ").trim();
    if (!sub || !prompt) continue;
    if (/^[-: ]+$/.test(sub) || /^[-: ]+$/.test(prompt)) continue;
    if (sub.toLowerCase() === "sub-category") continue;
    if (prompt.length < 40) continue;
    rows.push({ sub, prompt });
  }
  return rows;
}

function pickEvenly(list, count) {
  if (list.length <= count) return list;
  const step = list.length / count;
  const out = [];
  for (let i = 0; i < count; i += 1) out.push(list[Math.floor(i * step)]);
  return out;
}

async function build() {
  const prompts = [];

  const nano = parseNanoBanana(await fetchText(NANO_URL));
  for (const [index, entry] of pickEvenly(nano, NANO_PICK).entries()) {
    prompts.push({
      id: `nb-${index + 1}`,
      title: entry.title,
      category: "Gambar & Desain",
      use: entry.use,
      prompt: entry.prompt,
      sourceUrl: entry.sourceUrl,
      sourceLabel: entry.sourceLabel,
    });
  }

  for (const [file, category] of CONTENTIFY_FILES) {
    const rows = parseContentify(await fetchText(`${CONTENTIFY_BASE}/${file}.md`));
    for (const [index, row] of pickEvenly(rows, CONTENTIFY_PER_FILE).entries()) {
      prompts.push({
        id: `cf-${file}-${index + 1}`,
        title: `${row.sub} (${index + 1})`,
        category,
        use: `Siap pakai untuk ${row.sub.toLowerCase()}.`,
        prompt: row.prompt,
        sourceUrl: `https://github.com/alphatrait/100000-ai-prompts-by-contentifyai/blob/main/prompts/${file}.md`,
        sourceLabel: "Contentify AI Prompts",
      });
    }
  }

  const body = prompts
    .map((item) => {
      const encode = (value) => JSON.stringify(value);
      const extra = [
        item.sourceUrl ? `      sourceUrl: ${encode(item.sourceUrl)},` : "",
        item.sourceLabel ? `      sourceLabel: ${encode(item.sourceLabel)},` : "",
      ]
        .filter(Boolean)
        .join("\n");
      return `  {
    id: ${encode(item.id)},
    title: ${encode(item.title)},
    category: ${encode(item.category)},
    use: ${encode(item.use)},
    prompt: ${encode(item.prompt)},
${extra}
  },`;
    })
    .join("\n");

  const file = `// Dibuat otomatis oleh scripts/build-ai-tools-prompts.mjs — jangan diedit manual.
// Sumber: YouMind-OpenLab/awesome-nano-banana-pro-prompts (CC BY 4.0)
//         alphatrait/100000-ai-prompts-by-contentifyai
import type { AiPrompt } from "./prompts";

export const AI_PROMPT_LIBRARY: AiPrompt[] = [
${body}
];
`;
  await writeFile(new URL("../src/mini-apps/ai-tools/prompts-library.ts", import.meta.url), file, "utf8");
  console.log(`Ditulis ${prompts.length} prompt (nano-banana ${NANO_PICK}, contentify ${CONTENTIFY_FILES.length * CONTENTIFY_PER_FILE}).`);
}

await build();
