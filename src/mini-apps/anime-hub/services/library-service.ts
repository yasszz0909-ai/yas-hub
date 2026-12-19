import type { AnimeUserLibrary, LibraryItem, MetadataProvider } from "../types";

export type LibraryKind = "watchlist" | "favorites" | "history";

const EMPTY_LIBRARY: AnimeUserLibrary = {
  watchlist: [],
  favorites: [],
  history: [],
  schemaReady: false,
  configured: false,
};

export async function fetchUserLibrary(): Promise<AnimeUserLibrary> {
  try {
    const response = await fetch("/api/anime-hub/library", { cache: "no-store" });
    if (response.status === 401) return { ...EMPTY_LIBRARY, configured: true, schemaReady: true };
    if (!response.ok) return EMPTY_LIBRARY;
    const payload = (await response.json()) as Partial<AnimeUserLibrary>;
    return {
      watchlist: Array.isArray(payload.watchlist) ? payload.watchlist : [],
      favorites: Array.isArray(payload.favorites) ? payload.favorites : [],
      history: Array.isArray(payload.history) ? payload.history : [],
      schemaReady: payload.schemaReady !== false,
      configured: payload.configured !== false,
    };
  } catch {
    return EMPTY_LIBRARY;
  }
}

export interface LibraryMutation {
  kind: LibraryKind;
  action: "add" | "remove" | "progress";
  item: {
    animeId: number;
    provider: MetadataProvider;
    title: string;
    coverImage?: string;
    episodeLabel?: string;
    positionSeconds?: number;
  };
}

export interface LibraryMutationResult {
  ok: boolean;
  error?: string;
}

export async function mutateUserLibrary(mutation: LibraryMutation): Promise<LibraryMutationResult> {
  try {
    const response = await fetch("/api/anime-hub/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mutation),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      return { ok: false, error: payload.error || "Gagal menyimpan data akun." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Koneksi gagal. Coba lagi." };
  }
}

export function isInLibrary(items: LibraryItem[], animeId: number, provider: MetadataProvider): boolean {
  return items.some((item) => item.animeId === animeId && item.provider === provider);
}
