/**
 * Normalisasi dan skor kecocokan judul anime.
 * - Mempertahankan penanda sekuel (season N, part N, final season, angka romawi).
 * - Skor Jaccard token + penalti musim/bagian.
 * - Ambang terima 0.7.
 */

export const TITLE_MATCH_THRESHOLD = 0.7;

const STOP_WORDS = new Set(["the", "a", "an", "of", "to", "in", "on", "and", "for"]);

const ROMAN: Record<string, string> = {
  i: "1",
  ii: "2",
  iii: "3",
  iv: "4",
  v: "5",
  vi: "6",
  vii: "7",
  viii: "8",
  ix: "9",
  x: "10",
};

function stripBrackets(value: string): string {
  return value.replace(/\[[^\]]*\]|\([^)]*\)/g, " ");
}

/**
 * Normalisasi judul untuk pencocokan dan pencarian.
 */
export function normalizeTitle(title: string): string {
  let value = (title || "").toLowerCase();
  value = stripBrackets(value);
  value = value.replace(
    /\b(sub\s*indo|subtitle\s*indonesia|subtitle\s*indo|subtitle|sub|indo|batch|mkv|mp4|hd|fhd|720p|1080p|480p|360p|full\s+episode|web-?dl|bd)\b/g,
    " "
  );
  value = value.replace(/&/g, " and ");
  value = value.replace(/[^a-z0-9\s]/g, " ");
  return value
    .split(/\s+/)
    .filter((token) => token && !STOP_WORDS.has(token))
    .join(" ");
}

function tokenSet(normalized: string): Set<string> {
  return new Set(normalized.split(" ").filter(Boolean));
}

export function extractSeasonMarker(title: string): string | null {
  const value = stripBrackets((title || "").toLowerCase());
  if (/\bfinal\s+season\b/.test(value)) return "final";
  const match =
    value.match(/\bseason\s*(\d{1,2})\b/) ||
    value.match(/\b(\d{1,2})(?:st|nd|rd|th)\s+season\b/) ||
    value.match(/\bs(\d{1,2})\b/);
  if (match) return String(Number(match[1]));
  const roman = value.match(/\b(ii|iii|iv|v|vi|vii|viii|ix|x)\b/) || value.match(/\b(i)\s*$/);
  if (roman) return ROMAN[roman[1]];
  return null;
}

export function extractPartMarker(title: string): string | null {
  const value = stripBrackets((title || "").toLowerCase());
  const match = value.match(/\bpart\s*(\d{1,2})\b/) || value.match(/\bcour\s*(\d{1,2})\b/);
  return match ? String(Number(match[1])) : null;
}

/**
 * Skor kecocokan dua judul (0..1).
 */
export function scoreTitleMatch(a: string, b: string): number {
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;

  const ta = tokenSet(na);
  const tb = tokenSet(nb);
  let intersection = 0;
  for (const token of ta) {
    if (tb.has(token)) intersection += 1;
  }
  const union = ta.size + tb.size - intersection;
  let score = union > 0 ? intersection / union : 0;

  const seasonA = extractSeasonMarker(a);
  const seasonB = extractSeasonMarker(b);
  if (seasonA && seasonB && seasonA !== seasonB) {
    score *= 0.35;
  } else if ((seasonA && !seasonB) || (!seasonA && seasonB)) {
    score *= 0.75;
  }

  const partA = extractPartMarker(a);
  const partB = extractPartMarker(b);
  if (partA && partB && partA !== partB) {
    score *= 0.5;
  } else if ((partA && !partB) || (!partA && partB)) {
    score *= 0.8;
  }

  return Math.round(score * 1000) / 1000;
}

export interface TitleCandidate {
  title: string;
}

export interface BestMatch<T extends TitleCandidate> {
  best: T | null;
  score: number;
  runnerUpScore: number;
  ambiguous: boolean;
}

/**
 * Pilih kandidat terbaik. Tandai ambigu bila dua judul berbeda sama-sama
 * lolos ambang dan skornya berdekatan (< 0.05).
 */
export function pickBestMatch<T extends TitleCandidate>(
  queryTitle: string,
  candidates: T[]
): BestMatch<T> {
  let best: T | null = null;
  let bestScore = 0;
  let runnerUpScore = 0;
  let runnerUp: T | null = null;

  for (const candidate of candidates) {
    const score = scoreTitleMatch(queryTitle, candidate.title);
    if (score > bestScore) {
      runnerUpScore = bestScore;
      runnerUp = best;
      bestScore = score;
      best = candidate;
    } else if (score > runnerUpScore) {
      runnerUpScore = score;
      runnerUp = candidate;
    }
  }

  const ambiguous = Boolean(
    best &&
      runnerUp &&
      bestScore >= TITLE_MATCH_THRESHOLD &&
      runnerUpScore >= TITLE_MATCH_THRESHOLD &&
      bestScore - runnerUpScore < 0.05 &&
      normalizeTitle(best.title) !== normalizeTitle(runnerUp.title)
  );

  return { best, score: bestScore, runnerUpScore, ambiguous };
}

const EPISODE_PATTERNS: RegExp[] = [
  /\b(?:episode|eps?|ep)\b\s*[.\-:#]?\s*(\d{1,4})\b/i,
  /#\s*(\d{1,4})\b/,
  /[-–—]\s*(\d{1,4})\s*(?:$|\[|\(|\b(?:sub|indo|tamat)\b)/i,
  /\b(\d{1,4})\s*$/,
];

/**
 * Ambil nomor episode dari judul video YouTube. Null bila tidak ada.
 */
export function extractEpisodeNumber(title: string): number | null {
  const value = title || "";
  for (const pattern of EPISODE_PATTERNS) {
    const match = value.match(pattern);
    if (match) {
      const number = Number(match[1]);
      if (Number.isFinite(number) && number > 0) return number;
    }
  }
  return null;
}

/**
 * Buang penanda episode dan tag kualitas dari judul video agar bisa dicocokkan
 * ke judul katalog.
 */
export function extractVideoBaseTitle(title: string): string {
  let value = (title || "").trim();
  value = stripBrackets(value);
  value = value.replace(
    /\b(?:episode|eps?|ep)\b\s*[.\-:#]?\s*\d{1,4}\b/gi,
    " "
  );
  value = value.replace(/\s[-–—]\s*\d{1,4}\s*$/g, " ");
  value = value.replace(/#\s*\d{1,4}\b/g, " ");
  value = value.replace(
    /\b(sub\s*indo|subtitle\s*indonesia|subtitle|sub|indo|batch|mkv|mp4|hd|fhd|720p|1080p|480p|360p)\b/gi,
    " "
  );
  return value.replace(/\s+/g, " ").trim();
}
