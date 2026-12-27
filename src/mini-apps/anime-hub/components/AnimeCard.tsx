"use client";

import Link from "next/link";
import { Clapperboard, Play, Star } from "lucide-react";
import { formatCatalogStatus } from "../format";

interface AnimeCardProps {
  malId: number;
  titleRomaji: string;
  titleEnglish?: string;
  posterUrl?: string;
  score?: number;
  hasYoutube?: boolean;
  watchable?: boolean;
  year?: number;
  episodes?: number;
  status?: string;
}

export default function AnimeCard({
  malId,
  titleRomaji,
  titleEnglish,
  posterUrl,
  score,
  hasYoutube = false,
  watchable = false,
  year,
  episodes,
  status,
}: AnimeCardProps) {
  const displayTitle = titleEnglish || titleRomaji;
  const statusLabel = status ? formatCatalogStatus(status) : "";

  return (
    <Link
      href={`/apps/anime-hub/${malId}`}
      aria-label={`Lihat detail ${displayTitle}`}
      className="ah-anime-card"
    >
      <div className="ah-anime-poster">
        {posterUrl ? (
          <img
            src={posterUrl}
            alt={displayTitle}
            className="ah-anime-poster-img"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]">
            <Clapperboard className="h-7 w-7" aria-hidden="true" />
          </div>
        )}

        <div className="ah-anime-overlay" aria-hidden="true">
          <span className="ah-anime-play">
            <Play className="h-3.5 w-3.5 fill-current" />
          </span>
        </div>

        {hasYoutube ? (
          <span className="ah-anime-badge ah-anime-badge-accent">
            <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
            YouTube
          </span>
        ) : watchable ? (
          <span className="ah-anime-badge ah-anime-badge-accent">
            Bisa Ditonton
          </span>
        ) : null}

        {score ? (
          <span className="ah-anime-score" aria-label={`Skor ${score.toFixed(1)}`}>
            <Star className="h-3 w-3 fill-current text-amber-400" aria-hidden="true" />
            {score.toFixed(1)}
          </span>
        ) : null}
      </div>

      <h3 className="ah-anime-title">{displayTitle}</h3>

      {(year || statusLabel || episodes) && (
        <p className="ah-anime-meta">
          {year ? <span>{year}</span> : null}
          {statusLabel ? <span>{statusLabel}</span> : null}
          {episodes ? <span>{episodes} eps</span> : null}
        </p>
      )}
    </Link>
  );
}
