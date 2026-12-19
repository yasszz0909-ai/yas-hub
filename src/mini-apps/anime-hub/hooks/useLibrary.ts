"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/app/providers";
import {
  fetchUserLibrary,
  isInLibrary,
  mutateUserLibrary,
  type LibraryKind,
  type LibraryMutation,
} from "../services/library-service";
import type { AnimeUserLibrary, LibraryItem, MetadataProvider } from "../types";

const EMPTY: AnimeUserLibrary = {
  watchlist: [],
  favorites: [],
  history: [],
  schemaReady: false,
  configured: false,
};

export function useLibrary() {
  const { user, loading: authLoading } = useAuth();
  const [library, setLibrary] = useState<AnimeUserLibrary>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const userId = user?.id ?? null;

  const refresh = useCallback(async () => {
    if (!userId) return;
    const next = await fetchUserLibrary();
    setLibrary(next);
  }, [userId]);

  useEffect(() => {
    let active = true;
    if (!userId) {
      queueMicrotask(() => {
        if (active) setLibrary(EMPTY);
      });
      return () => {
        active = false;
      };
    }
    fetchUserLibrary()
      .then((next) => {
        if (active) setLibrary(next);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  const mutate = useCallback(
    async (mutation: Omit<LibraryMutation, "item"> & { item: LibraryMutation["item"] }) => {
      if (!userId) {
        setNotice("Masuk dengan Google untuk menyimpan data ini.");
        return false;
      }
      if (!library.schemaReady) {
        setNotice("Fitur akun AnimeHub belum tersedia. Tabel database belum dijalankan.");
        return false;
      }
      setBusy(true);
      setNotice("");
      try {
        const result = await mutateUserLibrary(mutation);
        if (!result.ok) {
          setNotice(result.error || "Gagal menyimpan data akun.");
          return false;
        }
        await refresh();
        return true;
      } finally {
        setBusy(false);
      }
    },
    [userId, library.schemaReady, refresh]
  );

  const toggle = useCallback(
    async (kind: "watchlist" | "favorites", anime: { id: number; provider: MetadataProvider; title: string; coverImage?: string }) => {
      const active = isInLibrary(kind === "watchlist" ? library.watchlist : library.favorites, anime.id, anime.provider);
      const ok = await mutate({
        kind,
        action: active ? "remove" : "add",
        item: {
          animeId: anime.id,
          provider: anime.provider,
          title: anime.title,
          coverImage: anime.coverImage,
        },
      });
      if (ok) {
        setNotice(
          active
            ? kind === "watchlist"
              ? "Dihapus dari Watchlist."
              : "Dihapus dari Favorit."
            : kind === "watchlist"
              ? "Ditambahkan ke Watchlist."
              : "Ditambahkan ke Favorit."
        );
      }
      return ok;
    },
    [library, mutate]
  );

  const recordHistory = useCallback(
    async (item: LibraryMutation["item"], episodeLabel?: string) => {
      if (!userId || !library.schemaReady) return false;
      const result = await mutateUserLibrary({
        kind: "history",
        action: "progress",
        item: { ...item, episodeLabel: episodeLabel ?? item.episodeLabel },
      });
      if (result.ok) {
        void refresh();
      }
      return result.ok;
    },
    [userId, library.schemaReady, refresh]
  );

  const isSaved = useCallback(
    (kind: "watchlist" | "favorites", animeId: number, provider: MetadataProvider) =>
      isInLibrary(kind === "watchlist" ? library.watchlist : library.favorites, animeId, provider),
    [library]
  );

  const historyFor = useCallback(
    (animeId: number, provider: MetadataProvider): LibraryItem | undefined =>
      library.history.find((item) => item.animeId === animeId && item.provider === provider),
    [library.history]
  );

  return {
    user,
    authLoading,
    library,
    busy,
    notice,
    setNotice,
    toggle,
    recordHistory,
    isSaved,
    historyFor,
    refresh,
  };
}

export type { LibraryKind };
