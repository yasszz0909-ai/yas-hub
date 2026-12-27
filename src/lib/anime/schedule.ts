/**
 * Fungsi jadwal tayang AnimeHub.
 * Sumber utama: endpoint jadwal Jikan (mal_id).
 * Cadangan: airingSchedules AniList (idMal) untuk hari yang dipilih.
 */

import { getCatalogSource } from "./sources.config";
import { isAdultOrExplicitContent } from "./content-safety";

export const SCHEDULE_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type ScheduleDayName = (typeof SCHEDULE_DAYS)[number];

export interface ScheduleBroadcast {
  day: ScheduleDayName | null;
  time: string | null;
  timezone: string | null;
}

export interface ScheduleItem {
  malId: number;
  title: string;
  posterUrl?: string;
  score?: number;
  genres: string[];
  broadcast: ScheduleBroadcast;
}

export interface ScheduleDay {
  day: ScheduleDayName;
  anime: ScheduleItem[];
}

export interface ScheduleResult {
  days: ScheduleDay[];
  source: "jikan" | "anilist" | "none";
}

const JIKAN_TIMEOUT_MS = 4000;
const ANILIST_TIMEOUT_MS = 6000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

const DAY_INDEX: Record<ScheduleDayName, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const DAY_ALIASES: Record<string, ScheduleDayName> = {
  senin: "monday",
  selasa: "tuesday",
  rabu: "wednesday",
  kamis: "thursday",
  jumat: "friday",
  "jum'at": "friday",
  sabtu: "saturday",
  minggu: "sunday",
  ahad: "sunday",
  monday: "monday",
  tuesday: "tuesday",
  wednesday: "wednesday",
  thursday: "thursday",
  friday: "friday",
  saturday: "saturday",
  sunday: "sunday",
};

/**
 * Normalisasi nama hari (Inggris atau Indonesia) menjadi nama hari Inggris.
 * Mengembalikan null jika tidak dikenali.
 */
export function normalizeScheduleDay(input: string): ScheduleDayName | null {
  return DAY_ALIASES[input.trim().toLowerCase()] ?? null;
}

function isScheduleDayName(value: unknown): value is ScheduleDayName {
  return typeof value === "string" && (SCHEDULE_DAYS as readonly string[]).includes(value);
}

function jikanBaseUrl(): string {
  return getCatalogSource("jikan")?.baseUrl || "https://api.jikan.moe/v4";
}

function anilistBaseUrl(): string {
  return getCatalogSource("anilist")?.baseUrl || "https://graphql.anilist.co";
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number, init: RequestInit = {}): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      ...init,
    });

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    return response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

function normalizeScheduleItem(item: unknown, fallbackDay: ScheduleDayName | null): ScheduleItem | null {
  const d = item as Record<string, unknown>;
  const malId = Number(d["mal_id"]);
  const title = d["title"] ? String(d["title"]) : "";

  if (!Number.isFinite(malId) || malId <= 0 || !title) {
    return null;
  }

  const images = d["images"] as Record<string, unknown> | undefined;
  const jpg = images?.["jpg"] as Record<string, unknown> | undefined;
  const genres = Array.isArray(d["genres"])
    ? (d["genres"] as unknown[])
        .map((g) => ((g as Record<string, unknown>)["name"] ? String((g as Record<string, unknown>)["name"]) : ""))
        .filter(Boolean)
    : [];

  if (isAdultOrExplicitContent({ title, genres, rating: d["rating"] ? String(d["rating"]) : undefined })) {
    return null;
  }

  const broadcast = d["broadcast"] as Record<string, unknown> | undefined;
  const broadcastDay = broadcast?.["day"];
  const day = isScheduleDayName(broadcastDay)
    ? broadcastDay
    : typeof broadcastDay === "string"
      ? normalizeScheduleDay(broadcastDay) ?? fallbackDay
      : fallbackDay;

  return {
    malId,
    title,
    posterUrl: jpg?.["image_url"] ? String(jpg["image_url"]) : undefined,
    score: d["score"] ? Number(d["score"]) : undefined,
    genres,
    broadcast: {
      day,
      time: broadcast?.["time"] ? String(broadcast["time"]) : null,
      timezone: broadcast?.["timezone"] ? String(broadcast["timezone"]) : null,
    },
  };
}

function buildDays(itemsByDay: Map<ScheduleDayName, ScheduleItem[]>, onlyDay?: ScheduleDayName): ScheduleDay[] {
  return SCHEDULE_DAYS.filter((day) => !onlyDay || day === onlyDay).map((day) => ({
    day,
    anime: itemsByDay.get(day) ?? [],
  }));
}

function formatJstTime(epochSeconds: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(epochSeconds * 1000));
}

/**
 * Jadwal cadangan dari AniList untuk satu hari (zona waktu JST, sama seperti Jikan).
 */
async function fetchAniListSchedule(day: ScheduleDayName): Promise<ScheduleItem[]> {
  const nowJst = new Date(Date.now() + JST_OFFSET_MS);
  const todayIndex = nowJst.getUTCDay();
  const diffDays = (DAY_INDEX[day] - todayIndex + 7) % 7;
  const startOfTodayJstMs =
    Date.UTC(nowJst.getUTCFullYear(), nowJst.getUTCMonth(), nowJst.getUTCDate()) - JST_OFFSET_MS;
  const startSeconds = Math.floor((startOfTodayJstMs + diffDays * 86_400_000) / 1000);
  const endSeconds = startSeconds + 86_400;

  const query = `
    query ($start: Int, $end: Int) {
      Page(page: 1, perPage: 50) {
        airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
          airingAt
          media {
            idMal
            title { romaji english }
            coverImage { large medium }
            averageScore
            genres
            isAdult
          }
        }
      }
    }
  `;

  const json = (await fetchJsonWithTimeout(anilistBaseUrl(), ANILIST_TIMEOUT_MS, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      query,
      variables: { start: startSeconds - 1, end: endSeconds },
    }),
  })) as {
    data?: {
      Page?: {
        airingSchedules?: Array<Record<string, unknown>>;
      };
    };
  };

  const rows = json.data?.Page?.airingSchedules ?? [];
  const items: ScheduleItem[] = [];
  const seen = new Set<number>();

  for (const row of rows) {
    const media = row["media"] as Record<string, unknown> | undefined;
    if (!media || media["isAdult"]) continue;

    const malId = Number(media["idMal"]);
    if (!Number.isInteger(malId) || malId <= 0 || seen.has(malId)) continue;

    const titleObj = media["title"] as Record<string, unknown> | undefined;
    const title = String(titleObj?.["romaji"] ?? titleObj?.["english"] ?? "");
    if (!title) continue;

    const genres = Array.isArray(media["genres"])
      ? (media["genres"] as unknown[]).filter(Boolean).map(String)
      : [];
    if (isAdultOrExplicitContent({ title, genres, isAdult: media["isAdult"] === true })) continue;

    const cover = media["coverImage"] as Record<string, unknown> | undefined;
    const airingAt = Number(row["airingAt"]);

    seen.add(malId);
    items.push({
      malId,
      title,
      posterUrl: cover?.["large"]
        ? String(cover["large"])
        : cover?.["medium"]
          ? String(cover["medium"])
          : undefined,
      score: media["averageScore"] ? Number(media["averageScore"]) / 10 : undefined,
      genres,
      broadcast: {
        day,
        time: Number.isFinite(airingAt) ? formatJstTime(airingAt) : null,
        timezone: "Asia/Tokyo",
      },
    });
  }

  items.sort((a, b) => (a.broadcast.time ?? "").localeCompare(b.broadcast.time ?? ""));
  return items;
}

/**
 * Ambil jadwal tayang anime.
 * `day` tidak wajib. Jika diisi, hanya hari itu yang diambil.
 */
export async function getAnimeSchedule(
  options: { day?: ScheduleDayName | null; page?: number; limit?: number } = {}
): Promise<ScheduleResult> {
  const { day = null, page = 1, limit = 25 } = options;
  const url = new URL(`${jikanBaseUrl()}/schedules`);
  url.searchParams.set("page", String(Math.max(1, page)));
  url.searchParams.set("limit", String(Math.max(1, Math.min(limit, 25))));
  url.searchParams.set("sfw", "true");
  if (day) {
    url.searchParams.set("filter", day);
  }

  const itemsByDay = new Map<ScheduleDayName, ScheduleItem[]>();

  try {
    const json = (await fetchJsonWithTimeout(url.toString(), JIKAN_TIMEOUT_MS)) as { data?: unknown[] };
    const rows = Array.isArray(json.data) ? json.data : [];

    for (const row of rows) {
      const item = normalizeScheduleItem(row, day);
      if (!item) continue;
      const itemDay = item.broadcast.day ?? day;
      if (!itemDay) continue;

      const list = itemsByDay.get(itemDay) ?? [];
      if (!list.some((existing) => existing.malId === item.malId)) {
        list.push(item);
        itemsByDay.set(itemDay, list);
      }
    }

    if (rows.length > 0) {
      return { days: buildDays(itemsByDay, day ?? undefined), source: "jikan" };
    }
  } catch {
    // Coba cadangan AniList.
  }

  if (day) {
    try {
      const items = await fetchAniListSchedule(day);
      if (items.length > 0) {
        const fallbackByDay = new Map<ScheduleDayName, ScheduleItem[]>();
        fallbackByDay.set(day, items);
        return { days: buildDays(fallbackByDay, day), source: "anilist" };
      }
    } catch {
      // Jatuh ke hasil kosong di bawah.
    }
  }

  return { days: buildDays(new Map(), day ?? undefined), source: "none" };
}
