/**
 * Normalisasi track subtitle dari berbagai sumber.
 *
 * Sumber memakai label dan kode bahasa yang berbeda ("Indonesian", "Indo",
 * "id", "English", "en", dst). Semua track diubah ke bentuk yang sama agar
 * pemutar menampilkan daftar subtitle yang konsisten.
 */

import type { SubtitleTrack } from "./types";

const LANGUAGE_ALIASES: Record<"id" | "en" | "ja", string[]> = {
  id: ["id", "ind", "indonesia", "indonesian", "indo", "bahasa indonesia"],
  en: ["en", "eng", "english", "inggris", "bahasa inggris"],
  ja: ["ja", "jp", "jpn", "japanese", "jepang", "nihongo"],
};

const LANGUAGE_LABELS: Record<"id" | "en" | "ja", string> = {
  id: "Indonesia",
  en: "English",
  ja: "Japanese",
};

/** Tebak bahasa dari kode, label, atau nama file subtitle. Default: English. */
export function normalizeSubtitleLanguage(value?: string): "id" | "en" | "ja" {
  const text = (value ?? "").toLowerCase();
  for (const [lang, aliases] of Object.entries(LANGUAGE_ALIASES) as Array<
    ["id" | "en" | "ja", string[]]
  >) {
    if (aliases.some((alias) => new RegExp(`(^|[^a-z])${alias}([^a-z]|$)`).test(text))) {
      return lang;
    }
  }
  return "en";
}

export function normalizeSubtitleLabel(lang: "id" | "en" | "ja"): string {
  return LANGUAGE_LABELS[lang];
}

function isUsableSubtitleUrl(url: string): boolean {
  if (!url || /\s/.test(url)) return false;
  if (url.startsWith("/")) return true;
  return /^https?:\/\//i.test(url);
}

/**
 * Samakan bahasa dan label, buang track tanpa URL, lalu dedupe menurut
 * bahasa + URL. Subtitle Indonesia selalu di depan.
 */
export function normalizeSubtitles(
  tracks: readonly SubtitleTrack[] | undefined
): SubtitleTrack[] {
  if (!tracks || tracks.length === 0) return [];
  const seen = new Set<string>();
  const result: SubtitleTrack[] = [];
  for (const track of tracks) {
    const url = (track?.url ?? "").trim();
    if (!isUsableSubtitleUrl(url)) continue;
    const lang = normalizeSubtitleLanguage(
      `${track.lang ?? ""} ${track.label ?? ""} ${url}`
    );
    const key = `${lang}|${url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      lang,
      label: normalizeSubtitleLabel(lang),
      url,
    });
  }
  return result.sort((a, b) => {
    const rank = (lang: string) => (lang === "id" ? 0 : lang === "en" ? 1 : 2);
    return rank(a.lang) - rank(b.lang);
  });
}
