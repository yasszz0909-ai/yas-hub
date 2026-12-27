import type { EpisodeKind, SourceStatus } from "./types";

export function cleanText(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

export function stripSubtitleSuffix(value: string): string {
  return cleanText(value)
    .replace(/\s+Subtitle\s+Indonesia\s*$/i, "")
    .replace(/\s+Sub\s+Indo\s*$/i, "");
}

export function slugFromUrl(value: string): string {
  try {
    const url = new URL(value);
    const segments = url.pathname.split("/").filter(Boolean);
    return segments[segments.length - 1] ?? "";
  } catch {
    return "";
  }
}

export function normalizeSourceStatus(
  value: string | null | undefined,
  fallback: SourceStatus
): SourceStatus {
  const normalized = cleanText(value).toLowerCase();
  if (!normalized) return fallback;
  if (normalized.includes("upcoming") || normalized.includes("not yet") || normalized.includes("belum")) {
    return "UPCOMING";
  }
  if (normalized.includes("complete") || normalized.includes("tamat") || normalized.includes("selesai")) {
    return "COMPLETED";
  }
  if (normalized.includes("ongoing") || normalized.includes("airing") || normalized.includes("tayang")) {
    return "ONGOING";
  }
  return fallback;
}

export function parseTotalEpisodes(value: string | null | undefined): number | null {
  const match = cleanText(value).match(/\d+/);
  if (!match) return null;
  const number = Number(match[0]);
  return Number.isFinite(number) ? number : null;
}

export function parseEpisodeNumber(
  title: string | null | undefined,
  url: string | null | undefined
): number | null {
  const titleMatch = cleanText(title).match(/(?:episode|eps\.?)\s*(\d+(?:\.\d+)?)/i);
  if (titleMatch) return Number(titleMatch[1]);
  if (url) {
    const urlMatch = url.match(/(?:episode|ep|eps)-(\d+(?:\.\d+)?)(?:-|$)/i);
    if (urlMatch) return Number(urlMatch[1]);
  }
  return null;
}

export function parseEpisodeKind(title: string | null | undefined): EpisodeKind {
  return /\b(special|ova|oad)\b/i.test(title ?? "") ? "special" : "regular";
}

export function parseYear(value: string | null | undefined): number | null {
  const match = cleanText(value).match(/\b(19|20)\d{2}\b/);
  return match ? Number(match[0]) : null;
}

export function parseIndonesianDate(value: string | null | undefined): string | null {
  const normalized = cleanText(value);
  if (!normalized) return null;

  const monthMap: Record<string, number> = {
    jan: 1,
    feb: 2,
    mar: 3,
    apr: 4,
    mei: 5,
    may: 5,
    jun: 6,
    jul: 7,
    agu: 8,
    ags: 8,
    aug: 8,
    sep: 9,
    okt: 10,
    oct: 10,
    nov: 11,
    des: 12,
    dec: 12,
  };

  const dayMonthYear = normalized.match(/(\d{1,2})\s+([A-Za-z]+),?\s*(\d{4})/);
  const monthDayYear = normalized.match(/([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})/);

  let dayText = "";
  let monthText = "";
  let yearText = "";
  if (dayMonthYear) {
    [, dayText, monthText, yearText] = dayMonthYear;
  } else if (monthDayYear) {
    [, monthText, dayText, yearText] = monthDayYear;
  } else {
    return null;
  }

  const month = monthMap[monthText.slice(0, 3).toLowerCase()];
  if (!month) return null;

  const day = Number(dayText);
  const year = Number(yearText);
  if (day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

export function qualityRank(value: string): number {
  const match = value.match(/(\d{3,4})/);
  return match ? Number(match[1]) : 0;
}

export function asciiSlug(value: string): string {
  return cleanText(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function decodeBase64(value: string): string | null {
  try {
    const decoded = Buffer.from(value, "base64").toString("utf8");
    return decoded.length > 0 ? decoded : null;
  } catch {
    return null;
  }
}
