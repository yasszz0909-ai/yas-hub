"use client";

import { ListVideo } from "lucide-react";
import type { PlaylistVideo } from "../services/playlist-types";

interface EpisodeListProps {
  videos: PlaylistVideo[];
  activeIndex: number;
  onSelect?: (index: number) => void;
}

/**
 * Episode list for a YouTube playlist.
 * Renders from playlist data (player capture, sync pipeline, or audited counts),
 * NOT from playback success. Titles are shown only when actually known;
 * otherwise the label stays "Video ke-N" — never guessed.
 */
export default function EpisodeList({ videos, activeIndex, onSelect }: EpisodeListProps) {
  if (videos.length === 0) return null;

  const hasTitles = videos.some((v) => v.title);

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
        Daftar Video Playlist ({videos.length})
      </h3>
      <ol className="grid max-h-72 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
        {videos.map((video, index) => {
          const active = index === activeIndex;
          const selectable = Boolean(video.videoId) && Boolean(onSelect);
          return (
            <li key={`${video.videoId ?? "count"}-${index}`}>
              <button
                type="button"
                onClick={() => video.videoId && onSelect?.(index)}
                disabled={!selectable}
                aria-current={active ? "true" : undefined}
                title={video.title ?? undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-[var(--yh-radius-control)] border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] ${
                  selectable ? "" : "cursor-default"
                } ${
                  active
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                }`}
              >
                <span className="min-w-0 truncate">
                  {video.title ? video.title : `Video ke-${index + 1}`}
                </span>
                {active && <span className="shrink-0 text-xs font-medium">Diputar</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-[var(--yh-text-muted)]">
        {hasTitles
          ? "Judul video diambil dari sumber resmi. Urutan mengikuti playlist resmi di YouTube."
          : "Urutan mengikuti playlist resmi di YouTube. Judul video belum tersedia tanpa YouTube Data API, jadi ditampilkan sebagai Video ke-N tanpa ditebak."}
      </p>
    </section>
  );
}
