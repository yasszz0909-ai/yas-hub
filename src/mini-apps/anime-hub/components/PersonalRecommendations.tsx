"use client";

import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import AnimeCard from "./AnimeCard";
import AnimeSkeleton from "./AnimeSkeleton";
import { useLibrary } from "../hooks/useLibrary";
import type { Anime } from "../types";

interface PersonalRecommendationsProps {
  onSelectAnime: (anime: Anime) => void;
  /** Judul yang sedang dibuka; genrenya memperkuat rekomendasi. */
  seedGenres?: string[];
  seedAnimeId?: number;
  excludeIds?: number[];
  limit?: number;
}

export default function PersonalRecommendations({
  onSelectAnime,
  seedGenres,
  seedAnimeId,
  excludeIds,
  limit = 8,
}: PersonalRecommendationsProps) {
  const lib = useLibrary();
  const [items, setItems] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(false);

  const historyIds = useMemo(
    () =>
      Array.from(
        new Set(
          lib.library.history
            .filter((item) => item.provider === "anilist")
            .map((item) => item.animeId)
        )
      ).slice(0, 20),
    [lib.library.history]
  );

  const seedKey = (seedGenres ?? []).filter(Boolean).join("|");
  const excludeKey = (excludeIds ?? []).join(",");
  const userId = lib.user?.id ?? null;

  useEffect(() => {
    const genres = seedKey ? seedKey.split("|") : [];
    // Tanpa benih genre: server membaca riwayat 90 hari sendiri (cache 10 menit
    // per pengguna). Bila riwayat kosong atau pengguna tamu, server mengirim
    // judul populer sebagai isi awal.
    if (genres.length === 0 && typeof seedAnimeId !== "number" && historyIds.length === 0) {
      let active = true;
      (async () => {
        setLoading(true);
        try {
          const res = await fetch(`/api/anime-hub/recommendations?limit=${limit}`, {
            cache: "no-store",
          });
          const payload = res.ok ? await res.json() : null;
          if (active) setItems(Array.isArray(payload?.items) ? payload.items : []);
        } catch {
          if (active) setItems([]);
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => {
        active = false;
      };
    }
    if (historyIds.length === 0 && genres.length === 0) return;

    let active = true;
    (async () => {
      setLoading(true);
      const exclude = Array.from(
        new Set([
          ...historyIds,
          ...(typeof seedAnimeId === "number" ? [seedAnimeId] : []),
          ...(excludeKey ? excludeKey.split(",").map(Number).filter(Number.isFinite) : []),
        ])
      );

      try {
        const res = await fetch("/api/anime-hub/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            historyIds,
            genres,
            excludeIds: exclude,
            limit,
          }),
          cache: "no-store",
        });
        const payload = res.ok ? await res.json() : null;
        if (!active) return;
        setItems(Array.isArray(payload?.items) ? payload.items : []);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [historyIds, seedKey, seedAnimeId, excludeKey, limit, userId]);

  if (!loading && items.length === 0) return null;

  return (
    <section aria-labelledby="personal-recommendations-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="personal-recommendations-heading"
            className="flex items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)]"
          >
            <Sparkles className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Rekomendasi untuk Anda
          </h2>
          <p className="text-xs text-[var(--yh-text-secondary)]">
            Berdasarkan genre dan riwayat tontonan.
          </p>
        </div>
      </div>
      {loading ? (
        <AnimeSkeleton count={6} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((anime) => (
            <AnimeCard
              key={`${anime.provider}:${anime.id}`}
              anime={anime}
              onSelect={onSelectAnime}
            />
          ))}
        </div>
      )}
    </section>
  );
}
