/**
 * Helper pencarian AnimeHub: riwayat lokal, saran judul, sorotan kata cocok,
 * dan sinkronisasi kata kunci ke URL. Semua fungsi aman dipanggil saat SSR.
 */

export const RECENT_SEARCHES_KEY = "animehub:recent-searches:v1";
export const MAX_RECENT_SEARCHES = 5;
export const SEARCH_DEBOUNCE_MS = 350;

export const POPULAR_SEARCH_SUGGESTIONS = [
  "One Piece",
  "Naruto",
  "Attack on Titan",
  "Demon Slayer",
  "Jujutsu Kaisen",
  "Spy x Family",
  "Solo Leveling",
  "Frieren",
  "Chainsaw Man",
  "My Hero Academia",
] as const;

export interface SearchStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStorage(): SearchStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function normalizeSearchQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ");
}

export function readRecentSearches(storage: SearchStorage | null = defaultStorage()): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string") continue;
      const q = normalizeSearchQuery(item);
      if (!q) continue;
      const key = q.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(q);
      if (out.length >= MAX_RECENT_SEARCHES) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function writeRecentSearches(
  list: string[],
  storage: SearchStorage | null = defaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list.slice(0, MAX_RECENT_SEARCHES)));
  } catch {
    // Ignore storage errors (quota, private mode, disabled storage).
  }
}

export function addRecentSearch(
  query: string,
  storage: SearchStorage | null = defaultStorage()
): string[] {
  const q = normalizeSearchQuery(query);
  const existing = readRecentSearches(storage);
  if (!q || !storage) return existing;
  const next = [q, ...existing.filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(
    0,
    MAX_RECENT_SEARCHES
  );
  writeRecentSearches(next, storage);
  return readRecentSearches(storage);
}

export function clearRecentSearches(storage: SearchStorage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore cleanup failure.
  }
}

/** Saran judul populer yang cocok dengan ketikan (awalan lebih dulu). */
export function getPopularSuggestions(query: string, limit = 5): string[] {
  const q = normalizeSearchQuery(query).toLowerCase();
  const source = POPULAR_SEARCH_SUGGESTIONS as readonly string[];
  if (!q) return source.slice(0, limit);
  const starts: string[] = [];
  const contains: string[] = [];
  for (const title of source) {
    const lower = title.toLowerCase();
    if (lower === q) continue;
    if (lower.startsWith(q)) starts.push(title);
    else if (lower.includes(q)) contains.push(title);
  }
  return [...starts, ...contains].slice(0, limit);
}

export function filterRecentByQuery(recent: string[], query: string, limit = 5): string[] {
  const q = normalizeSearchQuery(query).toLowerCase();
  if (!q) return recent.slice(0, limit);
  return recent.filter((item) => item.toLowerCase().includes(q)).slice(0, limit);
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

/** Pecah teks menjadi bagian biasa dan bagian yang cocok dengan kata kunci. */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const q = normalizeSearchQuery(query);
  if (!q || !text) return [{ text, match: false }];
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "gi");
  const parts: HighlightPart[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), match: false });
    }
    parts.push({ text: match[0], match: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), match: false });
  }
  return parts.length > 0 ? parts : [{ text, match: false }];
}

/** Ambil kata kunci `q` dari string query URL. */
export function readQueryFromUrl(search: string): string {
  try {
    return normalizeSearchQuery(new URLSearchParams(search).get("q") ?? "");
  } catch {
    return "";
  }
}

/**
 * Bangun URL dengan parameter `q` baru. Parameter lain (view, p, id, t)
 * dipertahankan agar tautan tetap bisa dibagikan.
 */
export function buildSearchUrl(currentSearch: string, query: string, pathname = ""): string {
  const params = new URLSearchParams(currentSearch);
  const q = normalizeSearchQuery(query);
  if (q) params.set("q", q);
  else params.delete("q");
  const qs = params.toString();
  return `${pathname}${qs ? `?${qs}` : ""}`;
}
