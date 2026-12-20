"use client";

import { ListVideo } from "lucide-react";

interface EpisodeListProps {
  videoIds: string[];
  activeIndex: number;
  onSelect?: (index: number) => void;
}

/**
 * Episode list for a YouTube playlist.
 * Video IDs come from the player (getPlaylist()), not from fabricated data.
 * YouTube title metadata is not fetched (no API key), so items are labeled by index.
 */
export default function EpisodeList({ videoIds, activeIndex, onSelect }: EpisodeListProps) {
  if (videoIds.length === 0) return null;

  return (
    <section
      aria-labelledby="anime-episode-list-heading"
      className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
    >
      <h3
        id="anime-episode-list-heading"
        className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--yh-text-primary)]"
      >
        <ListVideo className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
        Daftar Video Playlist ({videoIds.length})
      </h3>
      <ol className="grid max-h-72 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
        {videoIds.map((videoId, index) => {
          const active = index === activeIndex;
          return (
            <li key={`${videoId}-${index}`}>
              <button
                type="button"
                onClick={() => onSelect?.(index)}
                disabled={!onSelect}
                aria-current={active ? "true" : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-[var(--yh-radius-control)] border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-default ${
                  active
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                }`}
              >
                <span>Video ke-{index + 1}</span>
                {active && <span className="text-xs font-medium">Diputar</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-[var(--yh-text-muted)]">
        Urutan mengikuti playlist resmi di YouTube yang dimuat oleh pemutar. Nomor episode dan judul
        episode tidak ditebak karena metadata episode tidak tersedia tanpa YouTube Data API.
      </p>
    </section>
  );
}
