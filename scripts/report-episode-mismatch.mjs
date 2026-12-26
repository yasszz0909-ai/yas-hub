#!/usr/bin/env node
// Bandingkan total episode katalog (catalog.json) dengan jumlah episode dari
// sumber (stage-*.json). Hasil: reports/episode-mismatch.md.
//
// Catatan: `episodeCount` adalah jumlah episode di daftar adapter sumber, bukan
// total yang diklaim sumber. `episode` di laporan selalu nomor episode uji (1).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const DIR = "reports/anime-recheck";
const OUT = `${DIR}/episode-mismatch.md`;

const catalog = [
  ...JSON.parse(readFileSync(`${DIR}/catalog.json`, "utf8")),
  ...JSON.parse(readFileSync(`${DIR}/catalog-extra.json`, "utf8")),
];
const catalogs = new Map(catalog.map((item) => [item.animeId, item]));

const stageFiles = readdirSync(DIR)
  .filter((name) => /^stage-\d+\.json$/.test(name))
  .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));

const items = [];
for (const name of stageFiles) {
  const stage = JSON.parse(readFileSync(`${DIR}/${name}`, "utf8"));
  items.push(...(stage.items ?? []));
}

const compared = [];
const skipped = { noCatalogCount: 0, noSourceList: 0 };
let withCatalog = 0;
for (const item of items) {
  const cat = catalogs.get(item.animeId);
  const catalogEpisodes =
    cat && typeof cat.episodes === "number" && cat.episodes > 0 ? cat.episodes : null;
  if (catalogEpisodes === null) {
    skipped.noCatalogCount += 1;
    continue;
  }
  if (!item.episodeCount || item.episodeCount <= 0) {
    skipped.noSourceList += 1;
    continue;
  }
  withCatalog += 1;
  if (catalogEpisodes === item.episodeCount) continue;
  compared.push({
    animeId: item.animeId,
    title: item.title,
    format: item.format || cat.format || "-",
    catalogEpisodes,
    sourceEpisodes: item.episodeCount,
    diff: item.episodeCount - catalogEpisodes,
    source: item.source || "-",
    url: item.firstStreamUrl || "",
  });
}

const shorter = compared.filter((row) => row.diff < 0).sort((a, b) => a.diff - b.diff);
const longer = compared.filter((row) => row.diff > 0).sort((a, b) => b.diff - a.diff);
const big = compared.filter((row) => Math.abs(row.diff) >= 5);

function row(value) {
  const cells = [
    value.animeId,
    value.title.replace(/\|/g, "\\|"),
    value.format,
    value.catalogEpisodes,
    value.sourceEpisodes,
    value.diff > 0 ? `+${value.diff}` : value.diff,
    value.source,
    value.url ? `[buka](${value.url})` : "-",
    "",
  ];
  return `| ${cells.join(" | ")} |`;
}

const header = `# Selisih Jumlah Episode Katalog vs Sumber

Dibuat: ${new Date().toISOString().slice(0, 10)}
Sumber data: \`reports/anime-recheck/catalog.json\`, \`catalog-extra.json\`,
dan \`stage-*.json\` (16 tahap).

Cara baca: \`Katalog\` = total episode di AniList. \`Sumber\` = jumlah episode di
daftar adapter sumber saat recheck. \`episode\` di laporan recheck selalu nomor
episode uji (1), jadi hanya jumlah daftar yang bisa dibandingkan.

Angka:
- Total judul di laporan: ${items.length}
- Punya total episode katalog dan daftar episode sumber: ${withCatalog}
- Selisih: ${compared.length}
- Selisih >= 5 episode: ${big.length}
- Sumber lebih pendek: ${shorter.length}
- Sumber lebih panjang: ${longer.length}
- Tidak punya daftar episode sumber: ${skipped.noSourceList}
- Tidak punya total episode katalog: ${skipped.noCatalogCount}

Kolom \`Cek manual\` masih kosong. Isi \`cocok\`, \`sumber kurang\`, atau
\`katalog salah\` setelah membuka tautan sumber. Jangan pakai angka ini untuk
mengubah peta sumber sebelum ada status manual.

## Sumber lebih pendek dari katalog (${shorter.length})

| Anime ID | Judul | Format | Katalog | Sumber | Selisih | Sumber dipakai | Cek manual | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${shorter.map(row).join("\n")}

## Sumber lebih panjang dari katalog (${longer.length})

| Anime ID | Judul | Format | Katalog | Sumber | Selisih | Sumber dipakai | Cek manual | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${longer.map(row).join("\n")}
`;

writeFileSync(OUT, header);
console.log(
  JSON.stringify(
    {
      written: OUT,
      compared: compared.length,
      big: big.length,
      shorter: shorter.length,
      longer: longer.length,
      skipped,
    },
    null,
    2
  )
);
