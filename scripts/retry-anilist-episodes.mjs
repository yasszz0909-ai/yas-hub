#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const REPORT = path.join(ROOT, "reports/audit-episode-completeness.json");
const ANILIST_URL = "https://graphql.anilist.co";

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function fetchEp(id) {
  const query = `query ($id: Int) { Media(id: $id, type: ANIME) { id episodes } }`;
  const res = await fetch(ANILIST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: { id } }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const media = json?.data?.Media;
  return typeof media?.episodes === "number" ? media.episodes : null;
}

async function main() {
  const d = JSON.parse(fs.readFileSync(REPORT, "utf8"));
  const results = d.results;
  const missing = results.filter((r) => r.anilistEpisodes === null);
  console.log("missing", missing.length);
  let updated = 0;
  for (let i = 0; i < missing.length; i++) {
    const r = missing[i];
    try {
      const ep = await fetchEp(r.id);
      r.anilistEpisodes = ep;
      // recompute gaps
      const gaps = [];
      if (r.fetchError) gaps.push("fetch_error");
      if (r.sourceEpisodes <= 0) gaps.push("no_episodes");
      if (r.streamParsed <= 0) gaps.push("no_stream_ep1");
      if (r.streamDirect <= 0 && r.streamParsed > 0) gaps.push("no_direct_stream");
      if (ep && ep > 0 && r.sourceEpisodes > 0 && r.sourceEpisodes < ep) gaps.push("fewer_than_anilist");
      if (ep && ep > 0 && r.sourceEpisodes > ep * 3 + 5) gaps.push("much_more_than_anilist");
      r.gaps = gaps;
      r.ok = gaps.length === 0;
      updated++;
    } catch (e) {
      console.error(`id ${r.id} gagal:`, e instanceof Error ? e.message : e);
    }
    process.stdout.write(`[${i + 1}/${missing.length}] id=${r.id} aniEp=${r.anilistEpisodes}\\n`);
    await sleep(1200);
  }
  // recompute summary
  const summary = {
    total: results.length,
    ok: results.filter((r) => r.ok).length,
    gaps: results.filter((r) => !r.ok).length,
    byGap: {},
  };
  for (const r of results) for (const g of r.gaps) summary.byGap[g] = (summary.byGap[g] ?? 0) + 1;
  d.summary = summary;
  fs.writeFileSync(REPORT, JSON.stringify(d, null, 2));
  console.log("updated", updated);
  console.log(JSON.stringify(summary));
}

main().catch((e) => { console.error(e); process.exit(1); });
