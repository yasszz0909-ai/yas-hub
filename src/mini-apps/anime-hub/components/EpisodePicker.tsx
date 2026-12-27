import Link from "next/link";
import type { AnimeEpisode } from "../types";

interface EpisodePickerProps {
  malId: number;
  episodes: AnimeEpisode[];
  currentEpisode?: number;
}

export default function EpisodePicker({
  malId,
  episodes,
  currentEpisode,
}: EpisodePickerProps) {
  if (episodes.length === 0) {
    return (
      <div className="rounded-[var(--yh-radius-control)] border border-dashed border-[var(--yh-border-surface)] p-6 text-center text-sm text-[var(--yh-text-secondary)]">
        Daftar episode belum tersedia untuk anime ini.
      </div>
    );
  }

  return (
    <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
      {episodes.map((episode) => {
        const active = currentEpisode === episode.number;
        return (
          <Link
            key={episode.number}
            href={`/apps/anime-hub/${malId}/episode/${episode.number}`}
            title={episode.title || `Episode ${episode.number}`}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col gap-0.5 rounded-[var(--yh-radius-control)] border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] ${
              active
                ? "border-transparent bg-[var(--yh-accent)] text-[var(--yh-accent-fg)]"
                : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            }`}
          >
            <span className="font-semibold">Episode {episode.number}</span>
            {episode.title ? (
              <span
                className={`line-clamp-1 text-xs ${
                  active ? "text-inherit opacity-80" : "text-[var(--yh-text-muted)]"
                }`}
              >
                {episode.title}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
