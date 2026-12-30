/**
 * Favorit judul AnimeHub, disimpan di localStorage supaya bisa dibaca halaman
 * /favorit tanpa login.
 */
export const ANIME_FAVORITES_KEY = "animehub:favorites";

export interface AnimeFavoriteEntry {
  slug: string;
  title: string;
  posterUrl: string | null;
  addedAt: number;
}

function isEntry(value: unknown): value is AnimeFavoriteEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<AnimeFavoriteEntry>;
  return typeof entry.slug === "string" && entry.slug.length > 0 && typeof entry.title === "string";
}

export function readAnimeFavorites(): AnimeFavoriteEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ANIME_FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isEntry)
      .map((entry) => ({
        slug: entry.slug,
        title: entry.title,
        posterUrl: entry.posterUrl ?? null,
        addedAt: typeof entry.addedAt === "number" ? entry.addedAt : 0,
      }))
      .sort((a, b) => b.addedAt - a.addedAt);
  } catch {
    return [];
  }
}

function writeAnimeFavorites(entries: AnimeFavoriteEntry[]): void {
  try {
    window.localStorage.setItem(ANIME_FAVORITES_KEY, JSON.stringify(entries));
  } catch {
    // penyimpanan penuh/privat: abaikan
  }
}

export function isAnimeFavorite(slug: string): boolean {
  return readAnimeFavorites().some((entry) => entry.slug === slug);
}

/** @returns keadaan favorit setelah diubah (true = sekarang favorit). */
export function toggleAnimeFavorite(entry: Omit<AnimeFavoriteEntry, "addedAt">): boolean {
  const entries = readAnimeFavorites();
  const exists = entries.some((item) => item.slug === entry.slug);
  if (exists) {
    writeAnimeFavorites(entries.filter((item) => item.slug !== entry.slug));
    return false;
  }
  writeAnimeFavorites([
    { ...entry, addedAt: Date.now() },
    ...entries,
  ]);
  return true;
}

export function removeAnimeFavorite(slug: string): void {
  writeAnimeFavorites(readAnimeFavorites().filter((item) => item.slug !== slug));
}
