import type {
  AnimeLibraryStatus,
  AnimeUserLibrary,
  LibraryItem,
  MetadataProvider,
  WatchStatus,
} from "../types";

export type LibraryKind = "watchlist" | "favorites" | "history";

export const EMPTY_LIBRARY: AnimeUserLibrary = {
  watchlist: [],
  favorites: [],
  history: [],
  schemaReady: false,
  configured: false,
  status: "loading",
};

const VALID_STATUSES: readonly AnimeLibraryStatus[] = [
  "ok",
  "loading",
  "need-login",
  "not-configured",
  "table-missing",
  "server-error",
  "offline",
];

/** Pesan singkat untuk pengguna sesuai keadaan data akun. */
export function libraryStatusMessage(status: AnimeLibraryStatus): string {
  switch (status) {
    case "ok":
    case "loading":
      return "";
    case "need-login":
      return "Masuk dengan Google untuk menyimpan data ini.";
    case "not-configured":
      return "Fitur akun belum aktif di server ini. Hubungi admin situs.";
    case "table-missing":
      return "Data akun belum siap di database. Jalankan migrasi 20261225_016 dan 017 di Supabase.";
    case "offline":
      return "Koneksi ke server gagal. Periksa internet lalu coba lagi.";
    case "server-error":
    default:
      return "Server gagal membaca data akun. Coba lagi sebentar.";
  }
}

function normalizeStatus(value: unknown, fallback: AnimeLibraryStatus): AnimeLibraryStatus {
  return typeof value === "string" && (VALID_STATUSES as readonly string[]).includes(value)
    ? (value as AnimeLibraryStatus)
    : fallback;
}

export async function fetchUserLibrary(): Promise<AnimeUserLibrary> {
  let response: Response;
  try {
    response = await fetch("/api/anime-hub/library", { cache: "no-store" });
  } catch {
    return { ...EMPTY_LIBRARY, status: "offline" };
  }

  if (response.status === 401) {
    return { ...EMPTY_LIBRARY, configured: true, schemaReady: true, status: "need-login" };
  }

  let payload: Partial<AnimeUserLibrary> = {};
  try {
    payload = (await response.json()) as Partial<AnimeUserLibrary>;
  } catch {
    // Balasan tanpa JSON tetap dipetakan lewat status HTTP di bawah.
  }

  if (!response.ok) {
    const status = normalizeStatus(
      payload.status,
      payload.schemaReady === false ? "table-missing" : "server-error"
    );
    return { ...EMPTY_LIBRARY, status };
  }

  const status = normalizeStatus(payload.status, payload.schemaReady === false ? "table-missing" : "ok");

  return {
    watchlist: Array.isArray(payload.watchlist) ? payload.watchlist : [],
    favorites: Array.isArray(payload.favorites) ? payload.favorites : [],
    history: Array.isArray(payload.history) ? payload.history : [],
    schemaReady: status === "ok",
    configured: payload.configured !== false,
    status,
  };
}

export interface LibraryMutation {
  kind: LibraryKind;
  action: "add" | "remove" | "progress" | "status";
  item: {
    /** Status tonton untuk kind "watchlist" dan action "status". */
    status?: WatchStatus;
    episodesWatched?: number;
    animeId: number;
    provider: MetadataProvider;
    title: string;
    coverImage?: string;
    episodeLabel?: string;
    positionSeconds?: number;
    /** Sumber metadata asal, bila berbeda dari provider penyimpanan. */
    sourceProvider?: MetadataProvider;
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

/** Simpan status tonton dan jumlah episode Watchlist. */
export async function setWatchlistStatus(
  item: LibraryItem,
  status: WatchStatus,
  episodesWatched?: number
): Promise<LibraryMutationResult> {
  return mutateUserLibrary({
    kind: "watchlist",
    action: "status",
    item: {
      animeId: item.animeId,
      provider: item.provider,
      title: item.title,
      status,
      episodesWatched: episodesWatched ?? item.episodesWatched ?? 0,
    },
  });
}

export function isInLibrary(items: LibraryItem[], animeId: number, provider: MetadataProvider): boolean {
  return items.some((item) => item.animeId === animeId && item.provider === provider);
}
