import Link from "next/link";
import { Play, Star } from "lucide-react";
import type { AnimeCatalogItem } from "../types";
import { formatCatalogStatus } from "../format";

export default function AnimeHero({ item }: { item: AnimeCatalogItem }) {
  return (
    <section className="overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)]">
      <div className="grid gap-5 p-5 sm:grid-cols-[140px_1fr] sm:gap-6 sm:p-6 md:grid-cols-[180px_1fr]">
        <div className="aspect-[2/3] overflow-hidden rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]">
          {item.posterUrl ? (
            <img
              src={item.posterUrl}
              alt={item.titleRomaji}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[var(--yh-text-muted)]">
              Tanpa poster
            </div>
          )}
        </div>

        <div className="flex flex-col justify-center gap-3">
          <span className="inline-flex w-fit items-center rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
            Pilihan Utama
          </span>
          <h2 className="text-xl font-bold text-[var(--yh-text-primary)] sm:text-2xl">
            {item.titleRomaji}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--yh-text-secondary)]">
            {item.score ? (
              <span className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 fill-current text-amber-500" aria-hidden="true" />
                {item.score.toFixed(1)}
              </span>
            ) : null}
            {item.status && <span>{formatCatalogStatus(item.status)}</span>}
            {item.year && <span>{item.year}</span>}
            {item.episodes ? <span>{item.episodes} episode</span> : null}
          </div>

          {item.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.genres.slice(0, 5).map((genre) => (
                <span
                  key={genre}
                  className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-2 py-0.5 text-xs text-[var(--yh-text-secondary)]"
                >
                  {genre}
                </span>
              ))}
            </div>
          )}

          {item.synopsis && (
            <p className="line-clamp-3 text-sm text-[var(--yh-text-secondary)]">
              {item.synopsis}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href={`/apps/anime-hub/${item.malId}`}
              className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Lihat Detail
            </Link>
            <Link
              href={`/apps/anime-hub/${item.malId}/episode/1`}
              className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              Episode 1
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
