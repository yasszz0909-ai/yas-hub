/**
 * Indeks judul dari sumber streaming aktif (Otakudesu, Samehadaku, Nimegami).
 *
 * Dipakai untuk menandai anime katalog AniList sebagai "bisa ditonton" dan
 * untuk filter "Hanya streaming tersedia". Pencocokan judul memakai aturan
 * yang sama dengan resolver (normalizeTitle, seasonSignature, titleSimilarity)
 * supaya badge playable konsisten dengan hasil resolve sebenarnya.
 *
 * Indeks di-cache 6 jam di memori server. Kegagalan satu sumber tidak
 * menggagalkan sumber lain; bila semua gagal, indeks kosong (katalog tetap
 * memakai sumber statis PLAYABLE_CATALOG).
 */

import {
  parseNimegamiSitemap,
  normalizeTitle,
  seasonSignature,
  titleMarkerSignature,
} from "./resolver";
import { canPlay } from "./match-gate";
import { findSourceById, resolveSourceBaseUrl } from "./sources-config";

const INDEX_TTL_MS = 6 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 15000;
const MATCH_THRESHOLD = 0.70;
const MATCH_GOOD_ENOUGH = 0.92;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

/** Base URL dari konfigurasi sumber; kosong bila sumber dinonaktifkan. */
function configuredBaseUrl(id: string): string {
  const source = findSourceById(id);
  if (!source || !source.enabled) return "";
  return resolveSourceBaseUrl(source);
}

export type SourceName = "Otakudesu" | "Samehadaku" | "Nimegami";

export interface IndexedSourceTitle {
  source: SourceName;
  /** URL halaman anime di sumber. */
  id: string;
  /** Judul ter-normalisasi (huruf kecil, hanya a-z dan 0-9). */
  title: string;
  rawTitle: string;
  seasonSig: string;
  bigrams: Map<string, number>;
}

export interface SourceListing {
  id: string;
  title: string;
}

export interface SourceTitleIndex {
  entries: IndexedSourceTitle[];
  exact: Map<string, IndexedSourceTitle>;
  counts: Record<"otakudesu" | "samehadaku" | "nimegami", number>;
  fetchedAt: number;
}

export interface SourceMatch {
  source: SourceName;
  id: string;
  title: string;
  score: number;
}

function bigrams(value: string): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < value.length - 1; i++) {
    const key = value.slice(i, i + 2);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

function similarityFromBigrams(
  na: string,
  ba: Map<string, number>,
  nb: string,
  bb: Map<string, number>
): number {
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.length < 2 || nb.length < 2) return 0;
  let overlap = 0;
  let totalA = 0;
  let totalB = 0;
  for (const count of ba.values()) totalA += count;
  for (const [key, count] of bb) {
    totalB += count;
    overlap += Math.min(ba.get(key) ?? 0, count);
  }
  const dice = (2 * overlap) / (totalA + totalB);
  const containment = na.includes(nb) || nb.includes(na) ? 0.1 : 0;
  return Math.min(1, dice * 0.9 + containment);
}

function decodeHtmlTitle(value: string): string {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&#8211;/g, "-")
    .replace(/&#8212;/g, "-")
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

function titleFromSlug(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/-sub-indo(-\d+)?$/i, "")
    .replace(/-bd$/i, "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchWithTimeout(
  url: string,
  headers?: Record<string, string>
): Promise<Response> {
  return fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
      ...(headers ?? {}),
    },
    redirect: "follow",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
}

/** Ambil slug anime dari sitemap Otakudesu. */
export function parseOtakudesuSitemapSlugs(xml: string, baseUrl: string): string[] {
  const baseHost = new URL(baseUrl).hostname;
  const seen = new Set<string>();
  const regex = /<loc>([^<]+)<\/loc>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    let parsed: URL;
    try {
      parsed = new URL(match[1].trim());
    } catch {
      continue;
    }
    if (parsed.hostname !== baseHost) continue;
    const path = parsed.pathname;
    const animeMatch = path.match(/^\/anime\/([^/]+)\/?$/);
    if (!animeMatch) continue;
    const slug = decodeURIComponent(animeMatch[1]);
    if (seen.has(slug)) continue;
    seen.add(slug);
  }
  return Array.from(seen);
}

async function fetchOtakudesuTitles(): Promise<SourceListing[]> {
  const baseUrl = configuredBaseUrl("otakudesu");
  if (!baseUrl) return [];
  const res = await fetchWithTimeout(`${baseUrl}/sitemap.xml`);
  if (!res.ok) throw new Error(`Otakudesu sitemap HTTP ${res.status}`);
  const xml = await res.text();
  return parseOtakudesuSitemapSlugs(xml, baseUrl)
    .map((slug) => ({
      id: `${baseUrl}/anime/${encodeURIComponent(slug)}`,
      title: titleFromSlug(slug),
    }))
    .filter((entry) => Boolean(entry.title));
}

async function fetchNimegamiTitles(): Promise<SourceListing[]> {
  const baseUrl = configuredBaseUrl("nimegami");
  if (!baseUrl) return [];
  const res = await fetchWithTimeout(`${baseUrl}/sitemap.xml`);
  if (!res.ok) throw new Error(`Nimegami sitemap HTTP ${res.status}`);
  const xml = await res.text();
  return parseNimegamiSitemap(xml, baseUrl)
    .map((entry) => ({ id: entry.url, title: entry.title }))
    .filter((entry) => Boolean(entry.title));
}

async function fetchSamehadakuTitles(): Promise<SourceListing[]> {
  const baseUrl = configuredBaseUrl("samehadaku");
  if (!baseUrl) return [];
  const fields = "link,title";
  const first = await fetchWithTimeout(
    `${baseUrl}/wp-json/wp/v2/anime?per_page=100&page=1&_fields=${fields}`,
    { Accept: "application/json" }
  );
  if (!first.ok) throw new Error(`Samehadaku HTTP ${first.status}`);
  const totalPages = Math.min(
    30,
    Math.max(1, Number(first.headers.get("x-wp-totalpages") ?? "1") || 1)
  );
  const pages = [await first.json()];
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        fetchWithTimeout(
          `${baseUrl}/wp-json/wp/v2/anime?per_page=100&page=${i + 2}&_fields=${fields}`,
          { Accept: "application/json" }
        )
          .then((res) => (res.ok ? res.json() : []))
          .catch(() => [])
      )
    );
    pages.push(...rest);
  }
  const titles: SourceListing[] = [];
  for (const page of pages) {
    if (!Array.isArray(page)) continue;
    for (const item of page as Array<{ link?: string; title?: { rendered?: string } }>) {
      const title = decodeHtmlTitle(item?.title?.rendered ?? "");
      if (title && item?.link) titles.push({ id: item.link, title });
    }
  }
  return titles;
}

function buildIndex(sources: {
  otakudesu: SourceListing[];
  samehadaku: SourceListing[];
  nimegami: SourceListing[];
}): SourceTitleIndex {
  const entries: IndexedSourceTitle[] = [];
  const exact = new Map<string, IndexedSourceTitle>();
  const counts = {
    otakudesu: sources.otakudesu.length,
    samehadaku: sources.samehadaku.length,
    nimegami: sources.nimegami.length,
  };

  const groups: Array<[SourceName, SourceListing[]]> = [
    ["Otakudesu", sources.otakudesu],
    ["Samehadaku", sources.samehadaku],
    ["Nimegami", sources.nimegami],
  ];
  for (const [source, titles] of groups) {
    for (const listing of titles) {
      const normalized = normalizeTitle(listing.title);
      if (!normalized || exact.has(normalized)) continue;
      const entry: IndexedSourceTitle = {
        source,
        id: listing.id,
        title: normalized,
        rawTitle: listing.title,
        seasonSig: seasonSignature(normalized),
        bigrams: bigrams(normalized),
      };
      entries.push(entry);
      exact.set(normalized, entry);
    }
  }

  return { entries, exact, counts, fetchedAt: Date.now() };
}

let indexCache: SourceTitleIndex | null = null;
let indexPromise: Promise<SourceTitleIndex> | null = null;

async function buildIndexFromRemote(): Promise<SourceTitleIndex> {
  const [otakuRes, sameRes, nimeRes] = await Promise.allSettled([
    fetchOtakudesuTitles(),
    fetchSamehadakuTitles(),
    fetchNimegamiTitles(),
  ]);
  const pick = (result: PromiseSettledResult<SourceListing[]>): SourceListing[] =>
    result.status === "fulfilled" ? result.value : [];
  return buildIndex({
    otakudesu: pick(otakuRes),
    samehadaku: pick(sameRes),
    nimegami: pick(nimeRes),
  });
}

/** Indeks judul sumber (cache 6 jam). Tidak pernah melempar error. */
export async function getSourceTitleIndex(): Promise<SourceTitleIndex> {
  const now = Date.now();
  if (indexCache && now - indexCache.fetchedAt < INDEX_TTL_MS) {
    return indexCache;
  }
  if (!indexPromise) {
    indexPromise = buildIndexFromRemote()
      .then((index) => {
        if (index.entries.length > 0) indexCache = index;
        return index;
      })
      .catch(() => indexCache ?? buildIndex({ otakudesu: [], samehadaku: [], nimegami: [] }))
      .finally(() => {
        indexPromise = null;
      });
  }
  return indexPromise;
}

/**
 * Cari kecocokan judul anime (judul utama + Inggris + sinonim) ke indeks sumber.
 * Mengembalikan kecocokan terbaik dengan skor >= 0.55, atau null.
 */
export function matchSourceTitle(
  titles: Array<string | undefined | null>,
  index: SourceTitleIndex
): SourceMatch | null {
  if (index.entries.length === 0) return null;
  const queries = Array.from(
    new Set(
      titles
        .map((title) => normalizeTitle(title ?? ""))
        .filter((title) => title.length > 0)
    )
  );
  for (const query of queries) {
    const hit = index.exact.get(query);
    if (hit) return { source: hit.source, id: hit.id, title: hit.rawTitle, score: 1 };
  }

  let best: SourceMatch | null = null;
  for (const query of queries) {
    const querySig = seasonSignature(query);
    const queryBigrams = bigrams(query);
    for (const entry of index.entries) {
      const maxLength = Math.max(query.length, entry.title.length);
      if (
        Math.abs(query.length - entry.title.length) > maxLength * 0.9 &&
        !query.includes(entry.title) &&
        !entry.title.includes(query)
      ) {
        continue;
      }
      let score = similarityFromBigrams(query, queryBigrams, entry.title, entry.bigrams);
      if (score < 0.3) continue;
      // Musim/bagian berbeda adalah anime yang berbeda.
      if (querySig !== entry.seasonSig) {
        score *= querySig === "" || entry.seasonSig === "" ? 0.8 : 0.3;
      }
      if (!best || score > best.score) {
        best = { source: entry.source, id: entry.id, title: entry.rawTitle, score };
      }
    }
    if (best && best.score >= MATCH_GOOD_ENOUGH) break;
  }
  return best && best.score >= MATCH_THRESHOLD ? best : null;
}

/**
 * Cari kecocokan EXACT (judul ternormalisasi sama persis) untuk setiap sumber.
 * Dipakai resolver untuk sumber tambahan agar tidak salah ambil sekuel/OVA
 * yang judulnya hanya mirip.
 */
export function matchExactSourceTitles(
  titles: Array<string | undefined | null>,
  index: SourceTitleIndex,
  requiredTitles?: Array<string | undefined | null>
): SourceMatch[] {
  if (index.entries.length === 0) return [];
  const queries = new Set(
    titles.map((title) => normalizeTitle(title ?? "")).filter((title) => title.length > 0)
  );
  if (queries.size === 0) return [];
  const bestBySource = new Map<SourceName, SourceMatch>();
  for (const entry of index.entries) {
    if (!queries.has(entry.title)) continue;
    if (requiredTitles && !isTitleCompatibleTitles(requiredTitles, entry.rawTitle)) continue;
    // Gerbang judul tunggal: exact match tetap harus lolos kind/musim.
    const gateTitle = requiredTitles?.[0] ?? titles[0];
    if (gateTitle && !canPlay({ queryTitle: gateTitle, sourceTitle: entry.rawTitle }).allowed) continue;
    const current = bestBySource.get(entry.source);
    if (!current) {
      bestBySource.set(entry.source, {
        source: entry.source,
        id: entry.id,
        title: entry.rawTitle,
        score: 1,
      });
    }
  }
  return Array.from(bestBySource.values());
}

/**
 * Cari kecocokan judul terbaik untuk SETIAP sumber di indeks.
 * Dipakai resolver agar semua sumber (Otakudesu, Samehadaku, Nimegami)
 * bisa dipakai bersamaan, bukan hanya satu sumber terbaik.
 */
function isTitleCompatibleTitles(
  requestedTitles: Array<string | undefined | null>,
  candidateTitle: string
): boolean {
  const requestedSigs = new Set(
    requestedTitles
      .map((title) => seasonSignature(normalizeTitle(title ?? "")))
      .filter((sig): sig is string => Boolean(sig))
  );
  const candidateSig = seasonSignature(normalizeTitle(candidateTitle));
  if (requestedSigs.size > 0) {
    if (!(candidateSig !== "" && requestedSigs.has(candidateSig))) return false;
  } else if (candidateSig !== "") {
    return false;
  }
  const candidateMarkers = titleMarkerSignature(candidateTitle);
  return requestedTitles.some(
    (title) => titleMarkerSignature(title ?? "") === candidateMarkers
  );
}

export function matchSourceTitles(
  titles: Array<string | undefined | null>,
  index: SourceTitleIndex,
  requiredTitles?: Array<string | undefined | null>
): SourceMatch[] {
  if (index.entries.length === 0) return [];
  const compatible = (candidateTitle: string) =>
    !requiredTitles || isTitleCompatibleTitles(requiredTitles, candidateTitle);
  const queries = Array.from(
    new Set(
      titles
        .map((title) => normalizeTitle(title ?? ""))
        .filter((title) => title.length > 0)
    )
  );
  const bestBySource = new Map<SourceName, SourceMatch>();
  const consider = (match: SourceMatch) => {
    const current = bestBySource.get(match.source);
    if (!current || match.score > current.score) bestBySource.set(match.source, match);
  };

  for (const query of queries) {
    const hit = index.exact.get(query);
    if (hit && compatible(hit.rawTitle)) {
      consider({ source: hit.source, id: hit.id, title: hit.rawTitle, score: 1 });
    }
  }

  for (const query of queries) {
    const querySig = seasonSignature(query);
    const queryBigrams = bigrams(query);
    for (const entry of index.entries) {
      const current = bestBySource.get(entry.source);
      if (current && current.score >= MATCH_GOOD_ENOUGH) continue;
      if (!compatible(entry.rawTitle)) continue;
      const maxLength = Math.max(query.length, entry.title.length);
      if (
        Math.abs(query.length - entry.title.length) > maxLength * 0.9 &&
        !query.includes(entry.title) &&
        !entry.title.includes(query)
      ) {
        continue;
      }
      let score = similarityFromBigrams(query, queryBigrams, entry.title, entry.bigrams);
      if (score < 0.3) continue;
      // Musim/bagian berbeda adalah anime yang berbeda.
      if (querySig !== entry.seasonSig) {
        score *= querySig === "" || entry.seasonSig === "" ? 0.8 : 0.3;
      }
      consider({ source: entry.source, id: entry.id, title: entry.rawTitle, score });
    }
    if (
      bestBySource.size === 3 &&
      Array.from(bestBySource.values()).every((match) => match.score >= MATCH_GOOD_ENOUGH)
    ) {
      break;
    }
  }

  return Array.from(bestBySource.values()).filter((match) => match.score >= MATCH_THRESHOLD);
}

/** Statistik indeks untuk debug/verifikasi. */
export function getSourceIndexStats(index: SourceTitleIndex) {
  return {
    ...index.counts,
    uniqueTitles: index.entries.length,
    fetchedAt: index.fetchedAt,
  };
}

