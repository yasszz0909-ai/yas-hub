/**
 * Penyimpanan lokal AnimeHub: riwayat tontonan, bookmark, dan progres episode.
 * Semua akses localStorage dibungkus agar aman saat SSR dan saat penyimpanan diblokir.
 */

import type { BookmarkEntry, HistoryEntry, ProgressEntry } from "./types";

const HISTORY_KEY = "yashub.history.v1";
const BOOKMARKS_KEY = "yashub.bookmarks.v1";
const PROGRESS_KEY = "yashub.progress.v1";
const MAX_HISTORY = 30;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Simpan lokal gagal tidak memblokir UI.
  }
}

export function getHistory(): HistoryEntry[] {
  const list = readJson<HistoryEntry[]>(HISTORY_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function recordHistory(entry: Omit<HistoryEntry, "updatedAt">): HistoryEntry[] {
  const now = new Date().toISOString();
  const rest = getHistory().filter((item) => item.malId !== entry.malId);
  const next = [{ ...entry, updatedAt: now }, ...rest].slice(0, MAX_HISTORY);
  writeJson(HISTORY_KEY, next);
  return next;
}

export function removeHistory(malId: number): HistoryEntry[] {
  const next = getHistory().filter((item) => item.malId !== malId);
  writeJson(HISTORY_KEY, next);
  return next;
}

export function clearHistory(): void {
  writeJson(HISTORY_KEY, []);
}

export function getBookmarks(): BookmarkEntry[] {
  const list = readJson<BookmarkEntry[]>(BOOKMARKS_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export function isBookmarked(malId: number): boolean {
  return getBookmarks().some((item) => item.malId === malId);
}

export function toggleBookmark(entry: Omit<BookmarkEntry, "addedAt">): BookmarkEntry[] {
  const current = getBookmarks();
  const exists = current.some((item) => item.malId === entry.malId);
  const next = exists
    ? current.filter((item) => item.malId !== entry.malId)
    : [{ ...entry, addedAt: new Date().toISOString() }, ...current];
  writeJson(BOOKMARKS_KEY, next);
  return next;
}

function getProgressMap(): Record<string, ProgressEntry> {
  const map = readJson<Record<string, ProgressEntry>>(PROGRESS_KEY, {});
  return map && typeof map === "object" ? map : {};
}

export function getProgress(malId: number): ProgressEntry | null {
  return getProgressMap()[String(malId)] ?? null;
}

export function setProgress(malId: number, episode: number): void {
  const map = getProgressMap();
  map[String(malId)] = { malId, episode, updatedAt: new Date().toISOString() };
  writeJson(PROGRESS_KEY, map);
}
