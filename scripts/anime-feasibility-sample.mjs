/**
 * Sampling feasibilitas playable-first tanpa menulis database.
 *
 * Mengambil inventaris nyata tiap sumber, memilih judul secara merata,
 * mencocokkan ke MAL secara ketat, lalu memverifikasi minimal satu stream
 * (episode pertama/terakhir) dari detail sumber. Hasil ditulis ke
 * docs/anime-playable-feasibility-2026-12-27.json.
 *
 * Jalankan: node scripts/anime-feasibility-sample.mjs
 * Batasi jumlah: SAMPLE_PER_SOURCE=5 node scripts/anime-feasibility-sample.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { parseAnimeSailDetail, extractAnimeSailStreamingUrl } from "../src/lib/anime/animesail-adapter.ts";
import { parseOploverzEpisodes, extractOploverzStreamingUrl } from "../src/lib/anime/oploverz-adapter.ts";
import { parseOtakudesuDetail, extractOtakudesuStreamingUrl } from "../src/lib/anime/otakudesu-adapter.ts";
import { scoreTitleMatch } from "../src/lib/anime/title-match.ts";
import { isAdultOrExplicitContent } from "../src/lib/anime/content-safety.ts";

const TIMEOUT_MS = 12000;
const LIMIT_PER_SOURCE = Number(process.env.SAMPLE_PER_SOURCE || 0);
const SOURCES = [
  { id: "animesail", total: 34, sitemaps: 6, host: "anisail.com" },
  { id: "otakudesu", total: 33, sitemaps: 2, host: "otakudesu.host" },
  { id: "oploverz", total: 33, sitemaps: 0, host: "wajik-anime-api-teal.vercel.app" },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchText(url, mediaType = "text") {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: mediaType === "json" ? "application/json" : mediaType === "xml" ? "application/xml,text/xml" : "text/html,application/xhtml+xml",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      },
    });
    if (!response.ok) return { ok: false, status: response.status, text: "" };
    return { ok: true, status: response.status, text: await response.text() };
  } catch {
    return { ok: false, status: 0, text: "" };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url) {
  const result = await fetchText(url, "json");
  if (!result.ok) return { ok: false, status: result.status, json: null };
  try {
    return { ok: true, status: result.status, json: JSON.parse(result.text) };
  } catch {
    return { ok: false, status: result.status, json: null };
  }
}

function parseAnimeSitemap(xml, host) {
  const items = [];
  const seen = new Set();
  for (const match of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
    const url = match[1].replace(/&amp;/g, "&");
    try {
      const parsed = new URL(url);
      if (!parsed.hostname.endsWith(host)) continue;
      const slugMatch = parsed.pathname.match(/\/anime\/([a-z0-9][a-z0-9-]*)\/?/i);
      if (!slugMatch || seen.has(slugMatch[1])) continue;
      seen.add(slugMatch[1]);
      items.push({ slug: slugMatch[1], url });
    } catch {
      // Abaikan URL yang tidak valid.
    }
  }
  return items;
}

function titleFromSlug(slug) {
  return slug
    .replace(/-sub-indo$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase())
    .trim();
}

async function loadInventory(source) {
  if (source.id === "oploverz") {
    const result = await fetchJson("https://wajik-anime-api-teal.vercel.app/oploverz/anime");
    const sections = result.json?.data?.sectionList ?? [];
    const seen = new Set();
    const items = [];
    for (const section of sections) {
      for (const anime of section.animeList ?? []) {
        const slug = String(anime.slug ?? "").trim();
        const title = String(anime.title ?? "").trim();
        if (!slug || !title || seen.has(slug)) continue;
        seen.add(slug);
        items.push({ slug, title });
      }
    }
    return items;
  }

  const seen = new Set();
  const items = [];
  for (let page = 1; page <= source.sitemaps; page += 1) {
    const url = source.id === "animesail"
      ? `https://anisail.com/sitemap-post-type-anime-${page}.xml`
      : `https://otakudesu.host/anime-sitemap${page}.xml`;
    const result = await fetchText(url, "xml");
    if (!result.ok) continue;
    for (const item of parseAnimeSitemap(result.text, source.host)) {
      if (seen.has(item.slug)) continue;
      seen.add(item.slug);
      items.push({ slug: item.slug, title: titleFromSlug(item.slug) });
    }
  }
  return items;
}

function sampleEvenly(items, count) {
  if (items.length <= count) return items;
  const selected = [];
  const step = items.length / count;
  for (let i = 0; i < count; i += 1) {
    selected.push(items[Math.floor(i * step)]);
  }
  return selected;
}

function candidateTitles(candidate) {
  const titles = [];
  const add = (value) => {
    if (typeof value === "string" && value.trim()) titles.push(value.trim());
  };
  add(candidate.title);
  add(candidate.title_english);
  add(candidate.title_japanese);
  for (const title of candidate.titles ?? []) add(title.title);
  for (const synonym of candidate.synonyms ?? []) add(synonym);
  return Array.from(new Set(titles));
}

function chooseCandidate(sourceTitle, candidates) {
  const ranked = candidates
    .map((candidate) => {
      const titles = candidateTitles(candidate);
      const score = Math.max(0, ...titles.map((title) => scoreTitleMatch(sourceTitle, title)));
      return { candidate, score };
    })
    .filter((entry) => entry.score >= 0.8)
    .sort((a, b) => b.score - a.score);
  if (ranked.length === 0) return { status: "unmatched" };
  if (ranked.length > 1 && ranked[0].score - ranked[1].score <= 0.05) {
    return { status: "ambiguous", score: ranked[0].score };
  }
  const candidate = ranked[0].candidate;
  if (isAdultOrExplicitContent({
    title: candidate.title,
    genres: candidate.genres ?? [],
    rating: candidate.rating,
  })) {
    return { status: "adult", score: ranked[0].score };
  }
  return {
    status: "matched",
    score: ranked[0].score,
    malId: candidate.mal_id,
    matchedTitle: candidate.title,
  };
}

let lastJikanAt = 0;
async function searchJikan(title) {
  const wait = Math.max(0, 500 - (Date.now() - lastJikanAt));
  if (wait > 0) await sleep(wait);
  lastJikanAt = Date.now();
  const result = await fetchJson(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(title)}&limit=5&sfw=false`);
  if (!result.ok) return { ok: false, candidates: [] };
  return { ok: true, candidates: result.json?.data ?? [] };
}

let lastAniListAt = 0;
async function searchAniList(title) {
  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 5) {
        media(search: $search, type: ANIME, isAdult: false) {
          idMal title { romaji english native } synonyms genres
        }
      }
    }
  `;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const wait = Math.max(0, 2000 - (Date.now() - lastAniListAt));
    if (wait > 0) await sleep(wait);
    lastAniListAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query, variables: { search: title } }),
        signal: controller.signal,
      });
      if (response.status === 429 && attempt === 0) {
        await sleep(60_000);
        continue;
      }
      if (!response.ok) return { ok: false, candidates: [] };
      const json = await response.json();
      const candidates = (json?.data?.Page?.media ?? []).map((media) => ({
        mal_id: media.idMal,
        title: media.title?.romaji,
        title_english: media.title?.english,
        title_japanese: media.title?.native,
        synonyms: media.synonyms ?? [],
        genres: media.genres ?? [],
      }));
      return { ok: true, candidates };
    } catch {
      return { ok: false, candidates: [] };
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, candidates: [] };
}

function cleanSourceTitle(title) {
  return title
    .replace(/\s+subtitle\s+indonesia\s*$/i, "")
    .replace(/\s+sub\s+indo\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function strictMatch(rawTitle) {
  const sourceTitle = cleanSourceTitle(rawTitle);

  const anilist = await searchAniList(sourceTitle);
  if (anilist.ok) {
    const result = chooseCandidate(sourceTitle, anilist.candidates);
    return { ...result, via: "anilist" };
  }
  const jikan = await searchJikan(sourceTitle);
  if (jikan.ok) {
    const result = chooseCandidate(sourceTitle, jikan.candidates);
    return { ...result, via: "jikan" };
  }
  return { status: "error", reason: "metadata_api_gagal" };
}

function pickEpisodes(episodes) {
  const unique = [...new Map(
    episodes
      .filter((episode) => Number.isInteger(episode.episodeNumber) && episode.episodeNumber > 0)
      .map((episode) => [episode.episodeNumber, episode])
  ).values()].sort((a, b) => a.episodeNumber - b.episodeNumber);
  if (unique.length <= 2) return unique;
  return [unique[0], unique[unique.length - 1]];
}

async function inspectSource(source, item) {
  if (source.id === "oploverz") {
    const result = await fetchJson(`https://wajik-anime-api-teal.vercel.app/oploverz/anime/${item.slug}`);
    if (!result.ok) return { detailOk: false, reason: "detail_gagal", episodes: [] };
    const episodes = parseOploverzEpisodes(result.json);
    return {
      detailOk: true,
      genres: result.json?.data?.details?.genres ?? [],
      episodes: episodes.map((episode) => ({ ...episode, sourceSlug: episode.slug })),
      fetchStream: async (episode) => {
        const episodeResult = await fetchJson(`https://wajik-anime-api-teal.vercel.app/oploverz/episode/${episode.slug}`);
        return episodeResult.ok ? extractOploverzStreamingUrl(episodeResult.json) : null;
      },
    };
  }

  if (source.id === "otakudesu") {
    const result = await fetchJson(`https://otakudesu-api.vercel.app/api/anime/details/${item.slug}`);
    if (!result.ok) return { detailOk: false, reason: "detail_gagal", episodes: [] };
    const detail = parseOtakudesuDetail(result.json);
    return {
      detailOk: true,
      genres: detail.genres,
      episodes: detail.episodes,
      fetchStream: async (episode) => {
        const episodeResult = await fetchJson(`https://otakudesu-api.vercel.app/api/anime/stream/${episode.slug}`);
        return episodeResult.ok ? extractOtakudesuStreamingUrl(episodeResult.json) : null;
      },
    };
  }

  const detail = await fetchText(`https://anisail.com/anime/${item.slug}/`, "html");
  if (!detail.ok) return { detailOk: false, reason: "detail_gagal", episodes: [] };
  const parsed = parseAnimeSailDetail(detail.text);
  return {
    detailOk: true,
    genres: parsed.genres,
    episodes: parsed.episodes,
    fetchStream: async (episode) => {
      const episodeResult = await fetchText(episode.url, "html");
      return episodeResult.ok ? extractAnimeSailStreamingUrl(episodeResult.text) : null;
    },
  };
}

async function evaluate(source, item) {
  const base = {
    sourceId: source.id,
    slug: item.slug,
    title: item.title,
    matchStatus: "unmatched",
    detailOk: false,
    episodeCount: 0,
    testedEpisodes: [],
    verifiedEpisodes: [],
    status: "unmatched",
    reason: null,
  };

  if (isAdultOrExplicitContent({ title: item.title, genres: [] })) {
    return { ...base, matchStatus: "adult", status: "adult", reason: "judul_dewasa" };
  }

  const match = await strictMatch(item.title);
  const withMatch = {
    ...base,
    matchStatus: match.status,
    malId: match.malId ?? null,
    matchScore: match.score ?? null,
    matchedTitle: match.matchedTitle ?? null,
  };
  if (match.status !== "matched") {
    return {
      ...withMatch,
      status: match.status,
      reason: match.reason ?? `strict_match_${match.status}`,
    };
  }

  const detail = await inspectSource(source, item);
  if (!detail.detailOk) {
    return { ...withMatch, status: "error", reason: detail.reason ?? "detail_gagal" };
  }
  if (isAdultOrExplicitContent({ title: item.title, genres: detail.genres ?? [] })) {
    return { ...withMatch, detailOk: true, episodeCount: detail.episodes.length, status: "adult", reason: "genre_dewasa" };
  }
  if (detail.episodes.length === 0) {
    return { ...withMatch, detailOk: true, status: "unavailable", reason: "episode_tidak_ada" };
  }

  const selected = pickEpisodes(detail.episodes);
  const tested = [];
  const verified = [];
  for (const episode of selected) {
    const embedUrl = await detail.fetchStream(episode);
    const ok = Boolean(embedUrl);
    tested.push({ episodeNumber: episode.episodeNumber, ok });
    if (ok) verified.push(episode.episodeNumber);
  }

  return {
    ...withMatch,
    detailOk: true,
    episodeCount: detail.episodes.length,
    testedEpisodes: tested,
    verifiedEpisodes: verified,
    status: verified.length > 0 ? "verified" : "unavailable",
    reason: verified.length > 0 ? null : "stream_tidak_ada",
  };
}

async function main() {
  const report = {
    generatedAt: new Date().toISOString(),
    note: "Sampel nyata tanpa database. Bukan hasil backfill penuh.",
    method: "inventory -> strict MAL match -> detail -> first/last episode stream check",
    limitPerSource: LIMIT_PER_SOURCE || null,
    sources: [],
    totals: {},
  };

  for (const source of SOURCES) {
    const inventory = await loadInventory(source);
    const requested = LIMIT_PER_SOURCE || source.total;
    const sample = sampleEvenly(inventory, requested);
    console.log(`[${source.id}] inventory=${inventory.length} sample=${sample.length}`);
    const results = [];
    let index = 0;
    for (const item of sample) {
      index += 1;
      const result = await evaluate(source, item);
      results.push(result);
      console.log(`[${source.id}] ${index}/${sample.length} ${result.status}: ${item.title}`);
    }

    const counts = {
      inventory: inventory.length,
      sampled: sample.length,
      matched: results.filter((result) => result.matchStatus === "matched").length,
      adult: results.filter((result) => result.status === "adult").length,
      unmatched: results.filter((result) => result.status === "unmatched").length,
      ambiguous: results.filter((result) => result.status === "ambiguous").length,
      detailOk: results.filter((result) => result.detailOk).length,
      unavailable: results.filter((result) => result.status === "unavailable").length,
      errors: results.filter((result) => result.status === "error").length,
      verified: results.filter((result) => result.status === "verified").length,
    };
    counts.verifiedRate = sample.length > 0 ? Number((counts.verified / sample.length * 100).toFixed(1)) : 0;
    counts.failureReasons = {};
    for (const result of results) {
      if (result.status === "verified") continue;
      const reason = result.reason ?? result.status;
      counts.failureReasons[reason] = (counts.failureReasons[reason] ?? 0) + 1;
    }
    report.sources.push({ sourceId: source.id, counts, results });
  }

  report.totals = {
    inventory: report.sources.reduce((sum, source) => sum + source.counts.inventory, 0),
    sampled: report.sources.reduce((sum, source) => sum + source.counts.sampled, 0),
    verified: report.sources.reduce((sum, source) => sum + source.counts.verified, 0),
  };
  report.totals.verifiedRate = report.totals.sampled > 0
    ? Number((report.totals.verified / report.totals.sampled * 100).toFixed(1))
    : 0;

  const output = path.join(process.cwd(), "docs", "anime-playable-feasibility-2026-12-27.json");
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(report, null, 2));
  console.log(`Laporan ditulis ke ${output}`);
  console.log(JSON.stringify(report.totals));

  const lines = [
    "# Feasibility Sampel Playable-First AnimeHub",
    "",
    `Dibuat: ${report.generatedAt}`,
    "",
    "Catatan: sampel nyata tanpa database dan bukan hasil backfill penuh. Kriteria lulus = minimal satu episode (pertama/terakhir) memiliki URL embed.",
    "",
    "| Sumber | Inventory | Sampel | Cocok MAL ketat | Detail OK | Terverifikasi | Pass rate |",
    "|---|---:|---:|---:|---:|---:|---:|",
  ];
  for (const source of report.sources) {
    lines.push(`| ${source.sourceId} | ${source.counts.inventory} | ${source.counts.sampled} | ${source.counts.matched} | ${source.counts.detailOk} | ${source.counts.verified} | ${source.counts.verifiedRate}% |`);
  }
  lines.push(`| **Total** | ${report.totals.inventory} | ${report.totals.sampled} | - | - | ${report.totals.verified} | ${report.totals.verifiedRate}% |`);
  lines.push("", "## Alasan gagal", "");
  for (const source of report.sources) {
    lines.push(`### ${source.sourceId}`, "");
    for (const [reason, count] of Object.entries(source.counts.failureReasons)) {
      lines.push(`- ${reason}: ${count}`);
    }
    lines.push("");
  }
  const markdown = path.join(process.cwd(), "docs", "anime-playable-feasibility-2026-12-27.md");
  fs.writeFileSync(markdown, lines.join("\n"));
  console.log(`Ringkasan ditulis ke ${markdown}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
