"use client";

import Link from "next/link";
import { History, X } from "lucide-react";
import type { HistoryEntry } from "../types";

interface ContinueRailProps {
  entries: HistoryEntry[];
  onRemove: (malId: number) => void;
  onClear: () => void;
}

export default function ContinueRail({
  entries,
  onRemove,
  onClear,
}: ContinueRailProps) {
  if (entries.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)]">
          <History className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
          Lanjutkan Menonton
        </h2>
        <button
          type="button"
          onClick={onClear}
          className="rounded-[var(--yh-radius-control)] text-xs font-medium text-[var(--yh-text-muted)] underline-offset-2 transition-colors hover:text-[var(--yh-accent-text)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          Hapus riwayat
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {entries.map((entry) => {
          const progress =
            entry.totalEpisodes && entry.totalEpisodes > 0
              ? Math.min(entry.episode / entry.totalEpisodes, 1) * 100
              : null;

          return (
            <div key={entry.malId} className="relative w-40 shrink-0 sm:w-44">
              <Link
                href={`/apps/anime-hub/${entry.malId}/episode/${entry.episode}`}
                className="group flex flex-col gap-2 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-2.5 shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
              >
                <div className="aspect-[2/3] overflow-hidden rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-secondary)]">
                  {entry.posterUrl ? (
                    <img
                      src={entry.posterUrl}
                      alt={entry.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[var(--yh-text-muted)]">
                      Tanpa poster
                    </div>
                  )}
                </div>
                <p className="line-clamp-2 text-sm font-semibold text-[var(--yh-text-primary)] group-hover:text-[var(--yh-accent-text)]">
                  {entry.title}
                </p>
                <p className="text-xs text-[var(--yh-text-muted)]">
                  Episode {entry.episode}
                  {entry.totalEpisodes ? ` / ${entry.totalEpisodes}` : ""}
                </p>
                {progress !== null && (
                  <div
                    className="h-1.5 overflow-hidden rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)]"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent)]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </Link>
              <button
                type="button"
                onClick={() => onRemove(entry.malId)}
                aria-label={`Hapus ${entry.title} dari riwayat`}
                className="absolute right-1 top-1 rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-primary)]/90 p-1 text-[var(--yh-text-secondary)] transition-colors hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
