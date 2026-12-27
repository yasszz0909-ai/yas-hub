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
    <section className="space-y-1">
      <div className="ah-section-header">
        <div>
          <span className="ah-section-kicker">
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Aktivitas terakhir
          </span>
          <h2 className="ah-section-heading">Lanjutkan Menonton</h2>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-[var(--yh-text-muted)] underline-offset-2 transition-colors hover:text-[var(--yh-accent-text)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          Hapus riwayat
        </button>
      </div>

      <div className="ah-continue-rail">
        {entries.map((entry) => {
          const progress =
            entry.totalEpisodes && entry.totalEpisodes > 0
              ? Math.min(entry.episode / entry.totalEpisodes, 1) * 100
              : null;

          return (
            <div
              key={entry.malId}
              className="relative w-[18rem] shrink-0 sm:w-[19rem]"
            >
              <Link
                href={`/apps/anime-hub/${entry.malId}/episode/${entry.episode}`}
                className="ah-continue-card"
              >
                <div className="ah-continue-poster">
                  {entry.posterUrl ? (
                    <img
                      src={entry.posterUrl}
                      alt={entry.title}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[var(--yh-text-muted)]">
                      Tanpa poster
                    </div>
                  )}
                </div>

                <div className="ah-continue-body">
                  <div>
                    <span className="ah-continue-label">Lanjutkan</span>
                    <h3 className="ah-continue-title">{entry.title}</h3>
                    <p className="ah-continue-episode">
                      Episode {entry.episode}
                      {entry.totalEpisodes
                        ? ` dari ${entry.totalEpisodes}`
                        : ""}
                    </p>
                  </div>

                  {progress !== null && (
                    <div className="ah-progress" aria-hidden="true">
                      <span style={{ width: `${progress}%` }} />
                    </div>
                  )}
                </div>
              </Link>

              <button
                type="button"
                onClick={() => onRemove(entry.malId)}
                aria-label={`Hapus ${entry.title} dari riwayat`}
                className="ah-continue-remove"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
