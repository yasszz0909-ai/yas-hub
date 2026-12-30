/**
 * Buat draft changelog dari commit sejak tag terakhir.
 *
 * Usage:
 *   npx tsx scripts/changelog-draft.ts
 *   npx tsx scripts/changelog-draft.ts --write
 *   npx tsx scripts/changelog-draft.ts --since <ref> --limit 200
 *
 * Output: markdown di stdout; dengan --write juga ditulis ke .changelog-draft.md
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const write = args.includes("--write");
const sinceIndex = args.indexOf("--since");
const limitIndex = args.indexOf("--limit");
const limit = Math.max(
  1,
  Math.min(500, Number(limitIndex >= 0 ? args[limitIndex + 1] : 200) || 200),
);

function git(gitArgs: string[]): string {
  return execFileSync("git", gitArgs, { encoding: "utf8" }).trim();
}

let since = sinceIndex >= 0 ? (args[sinceIndex + 1] ?? "") : "";
if (!since) {
  try {
    since = git(["describe", "--tags", "--abbrev=0"]);
  } catch {
    since = "";
  }
}

let log = "";
try {
  log = git(["log", since ? `${since}..HEAD` : "HEAD", "--no-merges", "--pretty=format:%h|%s"]);
} catch {
  log = "";
}

const commits = log
  .split("\n")
  .filter(Boolean)
  .slice(0, limit)
  .map((line) => {
    const [hash, ...rest] = line.split("|");
    return { hash, subject: rest.join("|") };
  });

type Category = "added" | "changed" | "fixed" | "security" | "removed" | "improvement";

const TYPE_MAP: Record<string, Category> = {
  feat: "added",
  fix: "fixed",
  perf: "improvement",
  refactor: "changed",
  revert: "removed",
  security: "security",
  style: "changed",
  docs: "changed",
};

const CATEGORY_ORDER: Category[] = ["added", "improvement", "changed", "fixed", "security", "removed"];

const CATEGORY_LABEL: Record<Category, string> = {
  added: "Added",
  improvement: "Improvement",
  changed: "Changed",
  fixed: "Fixed",
  security: "Security",
  removed: "Removed",
};

const SKIP_TYPES = new Set(["chore", "test", "ci", "build", "wip"]);

const groups = new Map<Category, string[]>();
let included = 0;

for (const { hash, subject } of commits) {
  const match = /^(\w+)(?:\(([^)]+)\))?!?:\s*(.+)$/.exec(subject);
  if (!match) continue;
  const [, rawType, scope, message] = match;
  const type = rawType.toLowerCase();
  if (SKIP_TYPES.has(type)) continue;
  const category = TYPE_MAP[type];
  if (!category) continue;
  const entry = `${scope ? `**${scope}:** ` : ""}${message.replace(/\.$/, "")} (${hash})`;
  const bucket = groups.get(category) ?? [];
  bucket.push(entry);
  groups.set(category, bucket);
  included += 1;
}

if (included === 0) {
  console.log(`Tidak ada commit yang cocok untuk draft${since ? ` sejak ${since}` : ""}.`);
  process.exit(0);
}

const date = new Date().toISOString().slice(0, 10);
const lines: string[] = [
  "<!-- Draft changelog dibuat otomatis oleh scripts/changelog-draft.ts. Edit sebelum diterbitkan. -->",
  "",
  "## [Unreleased]",
  "",
  `Rentang: ${since ? `\`${since}\`..HEAD` : "semua commit"} · ${included} dari ${commits.length} commit · ${date}`,
  "",
];

for (const category of CATEGORY_ORDER) {
  const entries = groups.get(category);
  if (!entries || entries.length === 0) continue;
  lines.push(`### ${CATEGORY_LABEL[category]}`, "");
  for (const entry of entries) lines.push(`- ${entry}`);
  lines.push("");
}

const markdown = lines.join("\n");
console.log(markdown);

if (write) {
  writeFileSync(".changelog-draft.md", markdown, "utf8");
  console.log("Draft ditulis ke .changelog-draft.md");
}
