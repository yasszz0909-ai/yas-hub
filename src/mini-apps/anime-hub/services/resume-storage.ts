"use client";

export interface ResumeEntry {
  animeId: number;
  provider: string;
  title: string;
  coverImage?: string;
  episodeLabel?: string;
  positionSeconds: number;
  updatedAt: string;
}

const STORAGE_KEY = "anime-hub:resume:v1";

function readAll(): ResumeEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ResumeEntry[]) : [];
  } catch {
    return [];
  }
}

function writeAll(entries: ResumeEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 20)));
  } catch {
    // Ignore storage errors.
  }
}

export function loadResumeEntries(): ResumeEntry[] {
  return readAll().sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

export function saveResumeEntry(entry: Omit<ResumeEntry, "updatedAt"> & { updatedAt?: string }) {
  const all = readAll();
  const next: ResumeEntry = {
    ...entry,
    updatedAt: entry.updatedAt || new Date().toISOString(),
  };
  const filtered = all.filter(
    (item) => !(item.animeId === next.animeId && item.provider === next.provider)
  );
  filtered.unshift(next);
  writeAll(filtered);
}

export function getResumeEntry(provider: string, animeId: number): ResumeEntry | undefined {
  return readAll().find((item) => item.provider === provider && item.animeId === animeId);
}