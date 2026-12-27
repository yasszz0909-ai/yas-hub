/**
 * Pencocokan judul sumber ke mal_id yang ketat.
 *
 * Sumber cadangan memakai judul yang kadang berbeda ejaan dari MAL. Pencarian
 * metadata hanya dipakai untuk mendapatkan mal_id + metadata awal; mapping
 * baru dianggap sah setelah episode sumber benar-benar bisa diputar.
 */

import {
  mapAniListMediaToRow,
  mapJikanAnimeToRow,
  type CatalogRow,
} from "./catalog-mappers";
import {
  normalizeTitle,
  scoreTitleMatch,
  TITLE_MATCH_THRESHOLD,
} from "./title-match";

export type StrictMatchStatus = "matched" | "unmatched" | "ambiguous" | "adult" | "error";

export interface StrictMatchResult {
  status: StrictMatchStatus;
  malId?: number;
  matchScore?: number;
  catalog?: CatalogRow;
  reason?: string;
}

const SEARCH_TIMEOUT_MS = 8000;
const STRICT_THRESHOLD = Math.max(TITLE_MATCH_THRESHOLD, 0.8);
const JIKAN_MIN_INTERVAL_MS = 450;
const ANILIST_MIN_INTERVAL_MS = 2000;

let lastJikanRequestAt = 0;
let lastAniListRequestAt = 0;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function cleanSourceTitle(title: string): string {
  return title
    .replace(/\s+subtitle\s+indonesia\s*$/i, "")
    .replace(/\s+sub\s+indo\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function titleVariants(raw: Record<string, unknown>): string[] {
  const variants: string[] = [];
  const title = raw.title;
  if (isRecord(title)) {
    for (const key of ["romaji", "english", "native"]) {
      const value = asString(title[key]);
      if (value) variants.push(value);
    }
  } else {
    for (const key of ["title", "title_english", "title_japanese", "title_romaji"]) {
      const value = asString(raw[key]);
      if (value) variants.push(value);
    }
  }
  const synonyms = raw.synonyms;
  if (Array.isArray(synonyms)) {
    for (const synonym of synonyms) {
      const value = asString(synonym);
      if (value) variants.push(value);
    }
  }
  return Array.from(new Set(variants));
}

function chooseBestCandidate(
  sourceTitle: string,
  candidates: Array<{ raw: Record<string, unknown>; titles: string[]; malId: number }>
): { candidate: (typeof candidates)[number]; score: number; runnerUp: number } | null {
  let best: (typeof candidates)[number] | null = null;
  let bestScore = 0;
  let runnerUp = 0;

  for (const candidate of candidates) {
    let score = 0;
    for (const title of candidate.titles) {
      score = Math.max(score, scoreTitleMatch(sourceTitle, title));
    }
    if (score > bestScore) {
      runnerUp = bestScore;
      bestScore = score;
      best = candidate;
    } else if (score > runnerUp) {
      runnerUp = score;
    }
  }

  return best ? { candidate: best, score: bestScore, runnerUp } : null;
}

async function waitForJikanSlot(): Promise<void> {
  const waitMs = lastJikanRequestAt + JIKAN_MIN_INTERVAL_MS - Date.now();
  if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
  lastJikanRequestAt = Date.now();
}

async function fetchJikanSearch(query: string): Promise<unknown[]> {
  await waitForJikanSlot();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
  try {
    const params = new URLSearchParams({ q: query, limit: "8", sfw: "true" });
    const response = await fetch(`https://api.jikan.moe/v4/anime?${params.toString()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Jikan ${response.status}`);
    const json = (await response.json()) as { data?: unknown[] };
    return Array.isArray(json.data) ? json.data : [];
  } finally {
    clearTimeout(timer);
  }
}

async function waitForAniListSlot(): Promise<void> {
  const waitMs = lastAniListRequestAt + ANILIST_MIN_INTERVAL_MS - Date.now();
  if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
  lastAniListRequestAt = Date.now();
}

async function fetchAniListSearch(query: string): Promise<unknown[]> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await waitForAniListSlot();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
    try {
      const response = await fetch("https://graphql.anilist.co", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          query: `query ($search: String) {
            Page(perPage: 8) {
              media(search: $search, type: ANIME, isAdult: false) {
                idMal title { romaji english native } synonyms
                seasonYear episodes status season
                averageScore description(asHtml: false)
                coverImage { large medium extraLarge }
                genres studios { nodes { name } }
              }
            }
          }`,
          variables: { search: query },
        }),
        signal: controller.signal,
      });
      if (response.status === 429 && attempt === 0) {
        // Kuota AniList direset per menit; tunggu jendela berikutnya.
        await new Promise((resolve) => setTimeout(resolve, 60_000));
        continue;
      }
      if (!response.ok) throw new Error(`AniList ${response.status}`);
      const json = (await response.json()) as {
        data?: { Page?: { media?: unknown[] } };
      };
      return Array.isArray(json.data?.Page?.media) ? json.data!.Page!.media! : [];
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("AniList 429");
}

function matchCandidates(
  title: string,
  raw: unknown[],
  provider: "anilist" | "jikan"
): StrictMatchResult {
  const candidates = raw
    .filter(isRecord)
    .map((item) => {
      const malId = Number(provider === "jikan" ? item.mal_id : item.idMal);
      return { raw: item, malId, titles: titleVariants(item) };
    })
    .filter((item) => Number.isInteger(item.malId) && item.malId > 0 && item.titles.length > 0);

  const picked = chooseBestCandidate(title, candidates);
  if (!picked || picked.score < STRICT_THRESHOLD) {
    return { status: "unmatched", reason: "tidak_ada_judul_cukup_mirip" };
  }
  if (
    picked.runnerUp >= STRICT_THRESHOLD &&
    picked.score - picked.runnerUp < 0.05 &&
    picked.runnerUp > 0
  ) {
    return { status: "ambiguous", reason: "dua_kandidat_berdekatan" };
  }

  const catalog =
    provider === "jikan"
      ? mapJikanAnimeToRow(picked.candidate.raw)
      : mapAniListMediaToRow(picked.candidate.raw);
  if (!catalog) return { status: "adult", reason: "metadata_ditolak_filter_keamanan" };

  return {
    status: "matched",
    malId: catalog.mal_id,
    matchScore: picked.score,
    catalog,
  };
}

/**
 * Cari satu kandidat MAL. Ambigu/tidak ada hasil tidak dipaksakan.
 * AniList dicoba lebih dulu karena API ini lebih andal; Jikan menjadi
 * fallback bila AniList tidak menemukan judul yang cukup mirip.
 */
export async function findStrictMalMatch(sourceTitle: string): Promise<StrictMatchResult> {
  const title = cleanSourceTitle(sourceTitle);
  if (!title || !normalizeTitle(title)) {
    return { status: "unmatched", reason: "judul_sumber_kosong" };
  }

  let lastError: unknown = null;
  const providers: Array<{
    name: "anilist" | "jikan";
    fetchCandidates: (query: string) => Promise<unknown[]>;
  }> = [
    { name: "anilist", fetchCandidates: fetchAniListSearch },
    { name: "jikan", fetchCandidates: fetchJikanSearch },
  ];

  for (const provider of providers) {
    try {
      const raw = await provider.fetchCandidates(title);
      return matchCandidates(title, raw, provider.name);
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError) {
    return {
      status: "error",
      reason: `pencarian_metadata_gagal:${lastError instanceof Error ? lastError.constructor.name : "unknown"}`,
    };
  }
  return { status: "unmatched", reason: "tidak_ada_judul_cukup_mirip" };
}

export { cleanSourceTitle, STRICT_THRESHOLD };
