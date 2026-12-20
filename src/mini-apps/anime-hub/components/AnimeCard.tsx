"use client";

import { Play, Search, Tv } from "lucide-react";
import type { Anime } from "../types";
import { getStreamingStatusForAnime } from "../catalog/playable-catalog";

interface AnimeCardProps {
  anime: Anime;
  onSelect: (anime: Anime) => void;
}

export default function AnimeCard({ anime, onSelect }: AnimeCardProps) {
  const streaming = getStreamingStatusForAnime(anime);
  const available = anime.playable ?? streaming === "available";

  return (
    <button
      type="button"
      onClick={() => onSelect(anime)}
      aria-label={`Lihat detail ${anime.title}. ${
        available ? "Streaming tersedia." : "Cari di YouTube."
      }`}
      className="group flex h-full w-full flex-col overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-left shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--yh-bg-muted)]">
        {anime.coverImage ? (
          // Poster berasal dari CDN metadata publik (AniList/Jikan); memakai img biasa agar tidak perlu mengubah remotePatterns.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={anime.coverImage}
            alt={`Poster ${anime.title}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-[var(--yh-text-muted)]">
            <Tv className="h-8 w-8" aria-hidden="true" />
            <span className="text-xs">Poster tidak tersedia</span>
          </div>
        )}
        <span
          className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] px-2 py-0.5 text-[10px] font-semibold ${
            available
              ? "bg-emerald-600 text-white"
              : "bg-amber-500/15 text-amber-800 dark:text-amber-200"
          }`}
        >
          {available ? (
            <Play className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Search className="h-3 w-3" aria-hidden="true" />
          )}
          {available ? "Streaming Tersedia" : "Tersedia di YouTube"}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <span className="line-clamp-2 text-sm font-semibold text-[var(--yh-text-primary)]">
          {anime.title}
        </span>
        <span className="text-xs text-[var(--yh-text-muted)]">
          {[anime.year, anime.episodes ? `${anime.episodes} eps` : null, anime.format]
            .filter(Boolean)
            .join(" · ") || "Info belum tersedia"}
        </span>
      </div>
    </button>
  );
}
