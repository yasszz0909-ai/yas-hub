/**
 * Helper format dan label untuk UI AnimeHub.
 */

import type { ScheduleBroadcast, ScheduleDayName } from "./types";

export const SCHEDULE_DAY_ORDER: ScheduleDayName[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const SCHEDULE_DAY_LABELS: Record<ScheduleDayName, string> = {
  monday: "Senin",
  tuesday: "Selasa",
  wednesday: "Rabu",
  thursday: "Kamis",
  friday: "Jumat",
  saturday: "Sabtu",
  sunday: "Minggu",
};

const DAY_BY_INDEX: ScheduleDayName[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export function dayKeyFromDate(date: Date = new Date()): ScheduleDayName {
  return DAY_BY_INDEX[date.getDay()] ?? "monday";
}

export type CatalogStatusKind = "airing" | "completed" | "upcoming" | "unknown";

export function normalizeCatalogStatus(status?: string): CatalogStatusKind {
  if (!status) return "unknown";
  const value = status.toLowerCase();

  if (value.includes("not yet") || value.includes("upcoming") || value.includes("anons")) {
    return "upcoming";
  }
  if (value.includes("airing") || value.includes("releasing") || value.includes("ongoing")) {
    return "airing";
  }
  if (value.includes("finished") || value.includes("complete") || value.includes("released")) {
    return "completed";
  }
  return "unknown";
}

export function formatCatalogStatus(status?: string): string {
  switch (normalizeCatalogStatus(status)) {
    case "airing":
      return "Sedang Tayang";
    case "completed":
      return "Selesai";
    case "upcoming":
      return "Akan Tayang";
    default:
      return status || "-";
  }
}

export function formatBroadcastTime(broadcast: ScheduleBroadcast): string {
  if (!broadcast.time) return "Waktu belum tersedia";

  const timezone = broadcast.timezone?.includes("Tokyo")
    ? "JST"
    : broadcast.timezone || "";

  return timezone ? `${broadcast.time} ${timezone}` : broadcast.time;
}
