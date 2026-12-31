import type { TursoCatalogAnime } from "./turso";

export const SCHEDULE_DAY_LABELS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export interface SnapshotScheduleDay {
  day: number;
  label: string;
  items: TursoCatalogAnime[];
}

export interface SnapshotSchedule {
  today: number;
  days: SnapshotScheduleDay[];
}

const WIB_OFFSET_MS = 7 * 3600 * 1000;

/** Indeks hari WIB: 0=Senin .. 6=Minggu. */
export function wibDayIndex(now: number): number {
  return (new Date(now + WIB_OFFSET_MS).getUTCDay() + 6) % 7;
}

/** Normalkan "7:05" / "07:05" jadi "07:05"; null bila tidak valid. */
export function normalizeAiringTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function statusOf(item: TursoCatalogAnime): string | null {
  return item.publicationStatus ?? null;
}

/**
 * Susun jadwal mingguan dari katalog.
 *
 * Aturan:
 *  - HIDDEN dibuang.
 *  - sourceStatus COMPLETED dibuang (jadwal basi).
 *  - airingStatus wajib "RELEASING" (sumber kebenaran AniList). Tanpa ini, data
 *    jadwal lama milik anime yang sudah tamat tidak boleh tampil.
 *  - airingDay harus 0..6, airingTime harus valid bila ada.
 *  - dikelompokkan per hari lalu diurutkan menurut jam (tanpa jam di akhir).
 */
export function buildSchedule(items: TursoCatalogAnime[], now: number = Date.now()): SnapshotSchedule {
  const grouped: TursoCatalogAnime[][] = SCHEDULE_DAY_LABELS.map(() => []);
  for (const item of items) {
    if (statusOf(item) === "HIDDEN") continue;
    if (item.sourceStatus === "COMPLETED") continue;
    if (item.airingStatus !== "RELEASING") continue;
    if (item.airingDay === null || item.airingDay === undefined) continue;
    if (item.airingDay < 0 || item.airingDay > 6) continue;
    const airingTime = normalizeAiringTime(item.airingTime);
    if (item.airingTime && !airingTime) continue;
    grouped[item.airingDay].push({ ...item, airingTime });
  }
  return {
    today: wibDayIndex(now),
    days: SCHEDULE_DAY_LABELS.map((label, day) => ({
      day,
      label,
      items: [...grouped[day]].sort(
        (a, b) =>
          (a.airingTime ?? "99:99").localeCompare(b.airingTime ?? "99:99") ||
          a.title.localeCompare(b.title, "id", { sensitivity: "base" }),
      ),
    })),
  };
}
