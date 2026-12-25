#!/usr/bin/env node
// Aggregate all stage-N.json + catalog.json + catalog-extra.json into summary.md and refresh README stage lines.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const DIR = "reports/anime-recheck";
const catalog = [
  ...JSON.parse(readFileSync(`${DIR}/catalog.json`, "utf8")),
  ...JSON.parse(readFileSync(`${DIR}/catalog-extra.json`, "utf8")),
];
const catMap = new Map(catalog.map((x) => [x.animeId, x]));

const files = readdirSync(DIR)
  .filter((f) => /^stage-\d+\.json$/.test(f))
  .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));

const stages = [];
const all = [];
for (const f of files) {
  const d = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8"));
  stages.push({ file: f, stage: d.stage, counts: d.counts || {}, finishedAt: d.finishedAt, items: d.items || [] });
  for (const it of d.items || []) all.push(it);
}

const statusOrder = ["ok", "no-stream", "no-match", "error", "skipped"];
const total = all.length;
const overall = Object.fromEntries(statusOrder.map((k) => [k, 0]));
for (const it of all) overall[it.status] = (overall[it.status] || 0) + 1;
const pct = (n) => (total ? ((n / total) * 100).toFixed(1) : "0.0");

const lowMatch = all.filter((x) => typeof x.matchScore === "number" && x.matchScore > 0 && x.matchScore < 1)
  .sort((a, b) => a.matchScore - b.matchScore);
const exactMatch = all.filter((x) => x.matchScore === 1).length;

const withEpisodesFromSource = all.filter((x) => x.episodeCount > 0);
const epDiffs = [];
for (const x of all) {
  if (x.episodeCount <= 0) continue;
  const cat = catMap.get(x.animeId);
  const catEp = cat && typeof cat.episodes === "number" ? cat.episodes : null;
  if (catEp == null) continue;
  if (catEp !== x.episodeCount) {
    epDiffs.push({ ...x, catalogEpisodes: catEp, diff: Math.abs(catEp - x.episodeCount), format: cat.format });
  }
}
const bigDiffs = epDiffs.filter((x) => x.diff >= 5).sort((a, b) => b.diff - a.diff);
const noEpList = all.filter((x) => x.episodeCount === 0);

const sourceCounts = {};
for (const x of all) {
  const k = x.source || "(kosong)";
  sourceCounts[k] = (sourceCounts[k] || 0) + 1;
}
const typeCounts = {};
for (const x of all) {
  for (const t of x.streamTypes || []) typeCounts[t] = (typeCounts[t] || 0) + 1;
}
const placeholder = all.filter((x) => String(x.firstStreamUrl || "").includes("{sub}") || String(x.firstStreamUrl || "").includes("{dub}"));

// Kategori hasil stream:
// - stream nyata: ada stream non-embed (hls/mp4)
// - embed AniPm saja: hanya stream embed dari AniPm
// - embed sumber lain: hanya stream embed dari sumber selain AniPm
// - benar-benar kosong: tidak ada stream sama sekali
const hasRealStream = (x) => (x.streamTypes || []).some((t) => t === "hls" || t === "mp4");
const categorize = (x) => {
  if (hasRealStream(x)) return "stream-nyata";
  if ((x.streamCount || 0) > 0) return x.source === "AniPm" ? "embed-anipm-saja" : "embed-sumber-lain";
  return "kosong";
};
const categoryOrder = ["stream-nyata", "embed-anipm-saja", "embed-sumber-lain", "kosong"];
const categoryCounts = Object.fromEntries(categoryOrder.map((k) => [k, 0]));
for (const x of all) categoryCounts[categorize(x)] = (categoryCounts[categorize(x)] || 0) + 1;
const categoryByStage = stages.map((s) => {
  const c = Object.fromEntries(categoryOrder.map((k) => [k, 0]));
  for (const x of s.items) c[categorize(x)] = (c[categorize(x)] || 0) + 1;
  return { stage: s.stage, ...c };
});

const md = [];
md.push("# Anime Recheck Summary");
md.push("");
md.push(`- Total anime diperiksa: ${total} (katalog 5000 + katalog tambahan ${catalog.length - 5000})`);
md.push(`- Selesai: ${new Date().toISOString()}`);
md.push("");
md.push("## Hasil per tahap");
md.push("");
md.push("| Tahap | Jumlah | ok | gagal | selesai |");
md.push("|---|---|---|---|---|");
for (const s of stages) {
  const c = s.counts;
  const ok = c.ok || 0;
  const fail = (c["no-stream"] || 0) + (c["no-match"] || 0) + (c.error || 0);
  md.push(`| ${s.stage} | ${s.items.length} | ${ok} | ${fail} | ${s.finishedAt || s.items.length ? (s.finishedAt || "selesai (waktu tidak tercatat)") : "belum selesai"} |`);
}
md.push("");
md.push("## Status keseluruhan");
md.push("");
md.push("| status | jumlah | % |");
md.push("|---|---|---|");
for (const k of statusOrder) md.push(`| ${k} | ${overall[k]} | ${pct(overall[k])}% |`);
md.push("");
md.push("## Kategori hasil stream");
md.push("");
md.push("| kategori | jumlah | % |");
md.push("|---|---|---|");
for (const k of categoryOrder) md.push(`| ${k} | ${categoryCounts[k]} | ${pct(categoryCounts[k])}% |`);
md.push("");
md.push("Keterangan: stream nyata = stream non-embed (hls/mp4); embed AniPm saja = hanya embed dari AniPm; benar-benar kosong = tanpa stream (termasuk no-stream/no-match/error).");
md.push("");
md.push("| Tahap | stream nyata | embed AniPm saja | embed sumber lain | benar-benar kosong |");
md.push("|---|---|---|---|---|");
for (const r of categoryByStage) md.push(`| ${r.stage} | ${r["stream-nyata"]} | ${r["embed-anipm-saja"]} | ${r["embed-sumber-lain"]} | ${r.kosong} |`);
md.push("");
md.push("## Kesamaan judul (matchScore)");
md.push("");
md.push(`- Cocok persis (matchScore = 1): ${exactMatch} anime`);
md.push(`- Cocok < 1: ${lowMatch.length} anime`);
for (const x of lowMatch.slice(0, 40)) {
  md.push(`  - ${x.animeId} ${x.title} -> ${x.matchedTitle || "-"} (score ${x.matchScore}, ${x.source || "-"})`);
}
md.push("");
md.push("## Jumlah episode");
md.push("");
md.push(`- Anime yang daftar episodenya tersedia dari sumber: ${withEpisodesFromSource.length}`);
md.push(`- Berbeda dari total episode katalog: ${epDiffs.length} anime`);
md.push(`- Selisih >= 5 episode: ${bigDiffs.length} anime`);
for (const x of bigDiffs.slice(0, 40)) {
  md.push(`  - ${x.animeId} ${x.title}: katalog ${x.catalogEpisodes}, sumber ${x.episodeCount} (selisih ${x.diff}, ${x.format || "-"})`);
}
md.push("");
md.push(`- Tanpa daftar episode dari sumber (embed, tidak bisa dicek): ${noEpList.length} anime`);
md.push("");
md.push("## Sebaran sumber");
md.push("");
md.push("| sumber | jumlah |");
md.push("|---|---|");
for (const [k, v] of Object.entries(sourceCounts).sort((a, b) => b[1] - a[1])) md.push(`| ${k} | ${v} |`);
md.push("");
md.push("## Sebaran tipe stream");
md.push("");
md.push("| tipe | jumlah |");
md.push("|---|---|");
for (const [k, v] of Object.entries(typeCounts).sort((a, b) => b[1] - a[1])) md.push(`| ${k} | ${v} |`);
md.push("");
md.push("## Placeholder URL");
md.push("");
md.push(`- Item dengan placeholder \`{sub}\`/\`{dub}\` di stream pertama: ${placeholder.length}`);
md.push("");

// Extra-stage stats (stages 6+)
const extraStageItems = stages.filter((s) => s.stage >= 6).flatMap((s) => s.items);
const emptySourceExtra = extraStageItems.filter((x) => !x.source).length;
const placeExtra = extraStageItems.filter((x) => String(x.firstStreamUrl || "").match(/\{(sub|dub)\}/)).length;
md.push("## Temuan tahap 6.." + (stages.length ? stages[stages.length - 1].stage : "-"));
md.push("");
md.push(`- Anime diperiksa di tahap tambahan: ${extraStageItems.length}`);
md.push(`- Gagal (no-stream/no-match/error): ${extraStageItems.filter((x) => x.status !== "ok").length}`);
md.push(`- Sumber kosong: ${emptySourceExtra}; placeholder \`{sub}\`/\`{dub}\` di stream pertama: ${placeExtra}`);
md.push(`- Tanpa daftar episode dari sumber: ${extraStageItems.filter((x) => x.episodeCount === 0).length}`);
md.push(`- matchScore < 1: ${extraStageItems.filter((x) => typeof x.matchScore === "number" && x.matchScore > 0 && x.matchScore < 1).length}`);
md.push(`- Selisih episode >= 5 dari katalog: ${extraStageItems.filter((x) => { const c = catMap.get(x.animeId); return x.episodeCount > 0 && c && typeof c.episodes === "number" && Math.abs(c.episodes - x.episodeCount) >= 5; }).length}`);
md.push(`- Status HTTP selain 200: ${extraStageItems.filter((x) => x.httpStatus !== 200).length}`);
md.push("");

// Samples section
try {
  const samples = JSON.parse(readFileSync(`${DIR}/samples.json`, "utf8"));
  md.push("## Sampel ulang (10 anime acak per tahap 6.., endpoint live)");
  md.push("");
  md.push("| Tahap | sampel | HTTP 200 | stream > 0 | placeholder |");
  md.push("|---|---|---|---|---|");
  for (const s of samples.stages || []) {
    const p = s.picks || [];
    const ok = p.filter((x) => x.httpStatus === 200).length;
    const st = p.filter((x) => x.httpStatus === 200 && x.streamCount > 0).length;
    const ph = p.filter((x) => x.placeholder).length;
    md.push(`| ${s.stage} | ${p.length} | ${ok} | ${st} | ${ph} |`);
  }
  md.push("");
} catch {}

writeFileSync(`${DIR}/summary.md`, md.join("\n") + "\n");

// Refresh README stage lines (keep header, replace stage lines).
const doneLines = stages.map((s) => {
  const c = s.counts;
  const ok = c.ok || 0;
  const fail = (c["no-stream"] || 0) + (c["no-match"] || 0) + (c.error || 0);
  const date = (s.finishedAt || new Date().toISOString()).slice(0, 10);
  const status = s.items.length > 0 && s.items.length >= (s.expected || s.items.length) ? "selesai" : "berjalan";
  return `Tahap ${s.stage}: ${status}, ${ok} ok, ${fail} gagal, ${date}.`;
});
const readme = [
  "# Anime Recheck Progress",
  "",
  `Total anime: ${total}`,
  `Katalog utama: 5000, katalog tambahan: ${catalog.length - 5000}`,
  `Stages: 1..${stages.length} (1000 anime per stage)`,
  "",
  "Tahap 0: persiapan selesai, katalog 5000 anime (AniList ID 1..9608).",
  "Tahap 0b: perluasan katalog selesai, 10424 anime tambahan di katalog-extra.json (tahun rilis 1940..2027).",
  ...doneLines,
  "",
].join("\n");
writeFileSync(`${DIR}/README.md`, readme);
console.log(`summary updated: total=${total} ok=${overall.ok} fail=${overall["no-stream"] + overall["no-match"] + overall.error} placeholder=${placeholder.length} streamNyata=${categoryCounts["stream-nyata"]} embedAniPmSaja=${categoryCounts["embed-anipm-saja"]} kosong=${categoryCounts.kosong}`);
