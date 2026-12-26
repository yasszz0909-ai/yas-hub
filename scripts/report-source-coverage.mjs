#!/usr/bin/env node
// Cakupan sumber per judul dari hasil recheck. Tulis reports/source-coverage.md.
//
// Batas data: laporan recheck hanya menyimpan sumber utama dan jenis stream,
// bukan daftar semua sumber yang sempat dicoba. Jadi "judul punya >= 2 sumber"
// belum bisa dihitung dari berkas ini. Angka yang bisa dihitung: porsi sumber
// utama, porsi stream nyata (mp4/hls), dan judul yang hanya punya embed.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const DIR = "reports/anime-recheck";
const OUT = `${DIR}/source-coverage.md`;

const stageFiles = readdirSync(DIR)
  .filter((name) => /^stage-\d+\.json$/.test(name))
  .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));

const items = [];
for (const name of stageFiles) {
  const stage = JSON.parse(readFileSync(`${DIR}/${name}`, "utf8"));
  items.push(...(stage.items ?? []));
}

const total = items.length;
const pct = (value) => (total ? ((value / total) * 100).toFixed(1) : "0.0");

const bySource = new Map();
const byType = new Map();
let realStream = 0;
let embedOnly = 0;
let noStream = 0;
const embedOnlyLong = [];

for (const item of items) {
  const source = item.source || "(kosong)";
  const entry = bySource.get(source) ?? { titles: 0, real: 0, embed: 0 };
  entry.titles += 1;

  const types = Array.isArray(item.streamTypes) ? item.streamTypes : [];
  for (const type of types) byType.set(type, (byType.get(type) ?? 0) + 1);

  const hasReal = types.some((type) => type !== "embed" && type !== "youtube");
  const hasAny = types.length > 0 || item.streamCount > 0;
  if (hasReal) {
    entry.real += 1;
    realStream += 1;
  } else if (hasAny) {
    entry.embed += 1;
    embedOnly += 1;
    const episodes = item.episodeCount || 0;
    if (episodes >= 12) {
      embedOnlyLong.push({
        animeId: item.animeId,
        title: item.title,
        episodes,
        source,
        format: item.format || "-",
      });
    }
  } else {
    noStream += 1;
  }
  bySource.set(source, entry);
}

const sourceRows = [...bySource.entries()]
  .sort((a, b) => b[1].titles - a[1].titles)
  .map(
    ([name, entry]) =>
      `| ${name} | ${entry.titles} | ${pct(entry.titles)}% | ${entry.real} | ${entry.embed} |`
  );

const typeRows = [...byType.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([type, count]) => `| ${type} | ${count} | ${pct(count)}% |`);

embedOnlyLong.sort((a, b) => b.episodes - a.episodes);

const doc = `# Cakupan Sumber AnimeHub

Dibuat: ${new Date().toISOString().slice(0, 10)}
Sumber data: \`reports/anime-recheck/stage-*.json\` (${total} judul).

## Angka utama

| Ukuran | Jumlah | Porsi |
| --- | --- | --- |
| Judul dengan stream nyata (mp4/hls/archive/proxy) | ${realStream} | ${pct(realStream)}% |
| Judul hanya embed | ${embedOnly} | ${pct(embedOnly)}% |
| Judul tanpa stream | ${noStream} | ${pct(noStream)}% |
| Sumber utama berbeda dari AniPm | ${total - (bySource.get("AniPm")?.titles ?? 0)} | ${pct(total - (bySource.get("AniPm")?.titles ?? 0))}% |

Target rencana: minimal 30% judul punya dua sumber atau lebih. Angka itu belum
bisa dihitung dari laporan recheck, karena laporan hanya menyimpan sumber utama.
Butuh satu kali probe semua sumber per judul (bisa dari jaringan pengguna atau
dari CI), atau kolom \`sourceCount\` di laporan recheck berikutnya.

## Porsi sumber utama

| Sumber | Judul | Porsi | Stream nyata | Hanya embed |
| --- | --- | --- | --- | --- |
${sourceRows.join("\n")}

## Jenis stream

| Jenis | Kemunculan | Porsi |
| --- | --- | --- |
${typeRows.join("\n")}

## Kandidat cadangan: hanya embed, 12 episode atau lebih (${embedOnlyLong.length})

Judul ini paling rugi bila embed gagal. Urut dari episode terbanyak.

| Anime ID | Judul | Episode | Format | Sumber |
| --- | --- | --- | --- | --- |
${embedOnlyLong
  .slice(0, 100)
  .map((item) => `| ${item.animeId} | ${item.title.replace(/\|/g, "\\|")} | ${item.episodes} | ${item.format} | ${item.source} |`)
  .join("\n")}
`;

writeFileSync(OUT, doc);
console.log(
  JSON.stringify(
    { written: OUT, total, realStream, embedOnly, noStream, embedOnlyLong: embedOnlyLong.length },
    null,
    2
  )
);
