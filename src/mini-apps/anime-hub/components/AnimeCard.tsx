"use client";

import Link from "next/link";

interface AnimeCardProps {
  malId: number;
  titleRomaji: string;
  titleEnglish?: string;
  posterUrl?: string;
  score?: number;
  hasYoutube?: boolean;
}

export default function AnimeCard({
  malId,
  titleRomaji,
  titleEnglish,
  posterUrl,
  score,
  hasYoutube = false,
}: AnimeCardProps) {
  const displayTitle = titleEnglish || titleRomaji;
  const imageUrl = posterUrl || "/icon.svg";

  return (
    <Link
      href={`/apps/anime-hub/${malId}`}
      className="group flex flex-col gap-2 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-3 shadow-[var(--yh-shadow-card)] hover:border-[var(--yh-accent)] hover:shadow-[var(--yh-shadow-card-hover)] transition-all duration-[var(--yh-duration)]"
    >
      <div className="relative aspect-[2/3] rounded-[var(--yh-radius-control)] overflow-hidden bg-[var(--yh-bg-secondary)]">
        <img
          src={imageUrl}
          alt={displayTitle}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[var(--yh-duration)]"
          loading="lazy"
        />
        {hasYoutube && (
          <span className="absolute top-2 left-2 rounded-[var(--yh-radius-pill)] bg-emerald-500/90 px-2 py-0.5 text-xs font-semibold text-emerald-900">
            Resmi YouTube
          </span>
        )}
      </div>
      <h3 className="font-semibold text-[var(--yh-text-primary)] line-clamp-1 group-hover:text-[var(--yh-accent-text)]">
        {displayTitle}
      </h3>
      {score && (
        <p className="text-xs text-[var(--yh-text-muted)]">
          <span aria-hidden="true">★</span> {score.toFixed(1)}
        </p>
      )}
    </Link>
  );
}
