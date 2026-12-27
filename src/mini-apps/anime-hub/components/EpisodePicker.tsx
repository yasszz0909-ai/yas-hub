import Link from "next/link";
import type { AnimeEpisode } from "../types";

interface EpisodePickerProps {
  malId: number;
  episodes: AnimeEpisode[];
  currentEpisode?: number;
  compact?: boolean;
}

export default function EpisodePicker({
  malId,
  episodes,
  currentEpisode,
  compact = false,
}: EpisodePickerProps) {
  if (episodes.length === 0) {
    return (
      <div className="ah-state">
        Belum ada episode terverifikasi untuk judul ini.
      </div>
    );
  }

  return (
    <div
      className={`ah-episode-grid${compact ? " ah-episode-grid-compact" : ""}`}
    >
      {episodes.map((episode) => {
        const active = currentEpisode === episode.number;
        return (
          <Link
            key={episode.number}
            href={`/apps/anime-hub/${malId}/episode/${episode.number}`}
            title={episode.title || `Episode ${episode.number}`}
            aria-current={active ? "page" : undefined}
            className="ah-episode-tile"
          >
            <span className="text-sm font-semibold">Episode {episode.number}</span>
            {episode.title ? (
              <span className="ah-episode-tile-title">{episode.title}</span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
