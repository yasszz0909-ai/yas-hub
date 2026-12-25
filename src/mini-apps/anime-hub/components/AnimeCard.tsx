"use client";

import { Tv } from "lucide-react";
import type { Anime } from "../types";
import { highlightParts } from "../utils/search";
import { getDisplayTitle } from "@/lib/anime-stream/title-normalizer";

interface AnimeCardProps {
  anime: Anime;
  onSelect: (anime: Anime) => void;
  /** Kata kunci aktif; bagian judul yang cocok akan disorot. */
  query?: string;
  /** Bahasa judul yang ditampilkan. */
  titleLanguage?: "romaji" | "english";
}

export default function AnimeCard({ anime, onSelect, query, titleLanguage = "romaji" }: AnimeCardProps) {
  const displayTitle = getDisplayTitle(anime, titleLanguage);
  const titleParts = highlightParts(displayTitle, query ?? "");
  const statusLabel =
    anime.status === "upcoming"
      ? "Coming Soon"
      : anime.status === "ongoing"
        ? "On Going"
        : anime.status === "completed"
          ? "Completed"
          : null;
  const statusColor =
    anime.status === "upcoming"
      ? "bg-blue-600"
      : anime.status === "ongoing"
        ? "bg-emerald-600"
        : anime.status === "completed"
          ? "bg-slate-600"
          : "bg-slate-600";
  const streamLabel =
    anime.streamingStatus === "available"
      ? "Terverifikasi"
      : anime.streamingStatus === "matched"
        ? "Cocok (Belum Diverifikasi)"
        : null;
  const streamColor =
    anime.streamingStatus === "available"
      ? "bg-emerald-600"
      : "bg-amber-600";

  return (
    <button
      type="button"
      onClick={() => onSelect(anime)}
      aria-label={`Lihat detail ${displayTitle}.`}
      className="group flex h-full w-full flex-col overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-left shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--yh-bg-muted)]">
        {anime.coverImage ? (
          // Poster berasal dari CDN metadata publik (AniList/Tenrai); memakai img biasa agar tidak perlu mengubah remotePatterns.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={anime.coverImage}
            alt={`Poster ${displayTitle}`}
            loading="lazy"
            decoding="async"
            width={300}
            height={450}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-[var(--yh-text-muted)]">
            <Tv className="h-8 w-8" aria-hidden="true" />
            <span className="text-xs">Poster tidak tersedia</span>
          </div>
        )}
        {statusLabel && (
          <span className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] ${statusColor} px-2 py-0.5 text-[10px] font-semibold text-white`}>
            {statusLabel}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <span className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-[var(--yh-text-primary)]">
          {titleParts.map((part, index) =>
            part.match ? (
              <mark
                key={index}
                className="rounded-[3px] bg-[var(--yh-accent-soft)] px-0.5 text-[var(--yh-accent-text)]"
              >
                {part.text}
              </mark>
            ) : (
              <span key={index}>{part.text}</span>
            )
          )}
        </span>
        <span className="text-xs text-[var(--yh-text-muted)]">
          {[anime.year, anime.episodes ? `${anime.episodes} eps` : null, anime.format]
            .filter(Boolean)
            .join(" · ") || "Info belum tersedia"}
        </span>
        {streamLabel && (
          <span
            className={`mt-1 inline-flex w-fit items-center rounded-[var(--yh-radius-pill)] ${streamColor} px-2 py-0.5 text-[10px] font-semibold text-white`}
          >
            {streamLabel}
          </span>
        )}
      </div>
    </button>
  );
}
