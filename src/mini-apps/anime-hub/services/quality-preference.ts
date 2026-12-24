"use client";

/**
 * Preferensi kualitas bawaan pemutar AnimeHub.
 * Nilai: "auto" | "360p" | "480p" | "720p" | "1080p"
 */

export type DefaultQuality = "auto" | "360p" | "480p" | "720p" | "1080p";

const STORAGE_KEY = "anime-hub:default-quality:v1";

export const QUALITY_OPTIONS: readonly DefaultQuality[] = [
  "auto",
  "360p",
  "480p",
  "720p",
  "1080p",
];

export function readDefaultQuality(): DefaultQuality {
  if (typeof window === "undefined") return "auto";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw && (QUALITY_OPTIONS as readonly string[]).includes(raw)) {
      return raw as DefaultQuality;
    }
  } catch {
    // Abaikan penyimpanan yang diblokir.
  }
  return "auto";
}

export function saveDefaultQuality(value: DefaultQuality): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Abaikan penyimpanan yang diblokir.
  }
}

/** Pilih indeks sumber yang cocok dengan kualitas bawaan (auto = 0). */
export function pickDefaultQualityIndex(
  quality: DefaultQuality,
  sources: Array<{ quality?: string; resolution?: number }>
): number {
  if (quality === "auto" || sources.length === 0) return 0;
  const target = Number(quality.replace("p", ""));
  const exact = sources.findIndex((source) => source.quality === quality);
  if (exact >= 0) return exact;
  let bestIndex = 0;
  let bestDiff = Number.POSITIVE_INFINITY;
  sources.forEach((source, index) => {
    const value = source.resolution ?? Number(source.quality?.match(/(\d{3,4})/)?.[1] ?? 0);
    if (!value) return;
    const diff = Math.abs(value - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIndex = index;
    }
  });
  return bestIndex;
}
