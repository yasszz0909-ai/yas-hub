import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("Health: agregasi 24 jam & 7 hari, status hijau/kuning/merah, circuit-open", () => {
  const health = read("src/lib/anime/health.ts");
  assert.match(health, /export function summarizeSourceHealth/);
  assert.match(health, /export async function getSourceHealth/);
  assert.match(health, /export async function getCircuitOpenSourceIds/);
  assert.match(health, /okRate24h/);
  assert.match(health, /okRate7d/);
  assert.match(health, /p95LatencyMs24h/);
  assert.match(health, /avgLatencyMs24h/);
  assert.match(health, /HOUR_MS/);
  assert.match(health, /24 \* HOUR_MS/);
  assert.match(health, /7 \* 24 \* HOUR_MS/);
  assert.match(health, /"green" \| "yellow" \| "red"/);
  assert.match(health, /level = "red"/);
  assert.match(health, /circuitOpen:\s*level === "red"/);
  assert.match(health, /percentile\(latencies, 0\.95\)/);
  assert.doesNotMatch(health, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
});

test("Circuit-skip diterapkan di failover dan resolver", () => {
  const failover = read("src/lib/anime/failover.ts");
  assert.match(failover, /getCircuitOpenSourceIds/);
  assert.match(
    failover,
    /getConfiguredStreamingSources\(\)\.filter\(\s*\(?source\)? => !circuitOpen\.has\(source\.id\)\s*\)/s
  );

  const seed = read("src/lib/anime/seed.ts");
  assert.match(seed, /resolveAnimeStream/);
});

test("Dashboard kesehatan sumber tampil di /admin/anime; source-check tetap berfungsi", () => {
  const page = read("src/app/admin/anime/page.tsx");
  assert.match(page, /Kesehatan Sumber Streaming/);
  assert.match(page, /checks24h/);
  assert.match(page, /okRate24h/);
  assert.match(page, /avgLatencyMs24h/);
  assert.match(page, /p95LatencyMs24h/);
  assert.match(page, /dilewati/);
  assert.match(page, /\/api\/admin\/anime\/seed/);

  const seedRoute = read("src/app/api/admin/anime/seed/route.ts");
  assert.match(seedRoute, /getSourceHealth/);

  const sourceCheck = read("src/app/api/anime/source-check/route.ts");
  assert.match(sourceCheck, /anime_source_check/);
  assert.match(sourceCheck, /enforceRateLimit/);
});

test("recordSourceCheck menulis monitoring lewat db writer (bukan klien sesi)", () => {
  const failover = read("src/lib/anime/failover.ts");
  const start = failover.indexOf("export async function recordSourceCheck");
  assert.ok(start > 0);
  const block = failover.slice(start, start + 900);
  assert.match(block, /getAnimeDbWriter\(\)/);
  assert.match(block, /anime_source_check/);
  assert.doesNotMatch(block, /createClient/);
});
