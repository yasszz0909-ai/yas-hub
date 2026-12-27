import Link from "next/link";
import { ChevronLeft, ChevronRight, ListVideo } from "lucide-react";

interface EpisodeNavProps {
  malId: number;
  episode: number;
  totalEpisodes?: number;
}

export default function EpisodeNav({
  malId,
  episode,
  totalEpisodes,
}: EpisodeNavProps) {
  const hasPrev = episode > 1;
  const hasNext = !totalEpisodes || episode < totalEpisodes;
  const base = `/apps/anime-hub/${malId}/episode`;

  return (
    <nav className="ah-episode-nav" aria-label="Navigasi episode">
      {hasPrev ? (
        <Link href={`${base}/${episode - 1}`} className="ah-episode-nav-link">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Episode Sebelumnya
        </Link>
      ) : (
        <span className="ah-episode-nav-disabled" aria-disabled="true">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Episode Sebelumnya
        </span>
      )}

      <Link href={`/apps/anime-hub/${malId}`} className="ah-episode-nav-link">
        <ListVideo className="h-4 w-4" aria-hidden="true" />
        Daftar Episode
      </Link>

      {hasNext ? (
        <Link href={`${base}/${episode + 1}`} className="ah-episode-nav-link">
          Episode Berikutnya
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className="ah-episode-nav-disabled" aria-disabled="true">
          Episode Berikutnya
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
