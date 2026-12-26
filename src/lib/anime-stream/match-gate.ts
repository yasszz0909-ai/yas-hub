/**
 * Satu pintu keputusan "boleh putar atau tidak" untuk AnimeHub.
 *
 * Sebelum file ini ada, aturan kecocokan judul tersebar di resolver, normalizer,
 * dan pemutar. Karena itu satu judul bisa lolos di satu tempat dan ditolak di
 * tempat lain. Semua jalur pemutaran (peta terverifikasi, pencarian judul,
 * indeks katalog, cek episode) wajib lewat `canPlay`.
 */

import { normalizeTitleKey as normalizeTitle, titleSimilarity, hasKindQualifier } from "./title-normalizer.ts";

const ROMAN_SEASON: Record<string, number> = {
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
};

// Salinan dari resolver.ts (agar modul ini bisa diuji tanpa memuat resolver).
function seasonSignature(normalized: string): string {
  const season = normalized.match(/\bseason (\d+)\b/);
  if (season) return `season:${season[1]}`;
  const nth = normalized.match(/\b(\d+)(?:st|nd|rd|th) season\b/);
  if (nth) return `season:${nth[1]}`;
  const part = normalized.match(/\b(?:part|cour) (\d+)\b/);
  if (part) return `part:${part[1]}`;
  if (/\bfinal season\b/.test(normalized)) return "final";
  const roman = normalized.match(/\b(ii|iii|iv|v|vi|vii|viii|ix|x)$/);
  if (roman) return `season:${ROMAN_SEASON[roman[1]]}`;
  const shortSeason = normalized.match(/\bs(\d{1,2})$/);
  if (shortSeason) return `season:${shortSeason[1]}`;
  const trailing = normalized.match(/\b(\d{1,2})$/);
  if (trailing) return `num:${trailing[1]}`;
  return "";
}

export const VERIFIED_MATCH_SCORE = 0.9;

export interface MatchInput {
  queryTitle: string;
  sourceTitle: string;
  queryFormat?: string;
  sourceFormat?: string;
}

export interface MatchDecision {
  allowed: boolean;
  score: number;
  reason:
    | "cocok"
    | "skor-rendah"
    | "musim-berbeda"
    | "jenis-berbeda"
    | "judul-kosong";
}

export function canPlay(input: MatchInput): MatchDecision {
  const queryTitle = (input.queryTitle || "").trim();
  const sourceTitle = (input.sourceTitle || "").trim();
  if (!queryTitle || !sourceTitle) {
    return { allowed: false, score: 0, reason: "judul-kosong" };
  }

  const querySig = seasonSignature(normalizeTitle(queryTitle));
  const sourceSig = seasonSignature(normalizeTitle(sourceTitle));
  const seasonOneMismatch =
    (querySig === "" && sourceSig === "season:1") ||
    (sourceSig === "" && querySig === "season:1");

  const kindMismatch =
    hasKindQualifier(queryTitle.toLowerCase()) !==
    hasKindQualifier(sourceTitle.toLowerCase());

  let score = titleSimilarity(queryTitle, sourceTitle);
  if (querySig !== sourceSig && !seasonOneMismatch) {
    score *= querySig === "" || sourceSig === "" ? 0.8 : 0.3;
  }
  if (kindMismatch) {
    score = Math.min(score, 0.6);
  }

  if (score < VERIFIED_MATCH_SCORE) {
    let reason: MatchDecision["reason"] = "skor-rendah";
    if (kindMismatch) reason = "jenis-berbeda";
    else if (querySig !== sourceSig && !seasonOneMismatch) reason = "musim-berbeda";
    return { allowed: false, score, reason };
  }
  return { allowed: true, score, reason: "cocok" };
}