import Link from "next/link";
import { ChevronLeft, ChevronRight, ListVideo } from "lucide-react";

interface EpisodeNavProps {
  malId: number;
  episode: number;
  totalEpisodes?: number;
}

const buttonClass =
  "inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]";

const disabledClass =
  "inline-flex cursor-not-allowed items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] px-4 py-2 text-sm font-medium text-[var(--yh-text-muted)] opacity-60";

export default function EpisodeNav({
  malId,
  episode,
  totalEpisodes,
}: EpisodeNavProps) {
  const hasPrev = episode > 1;
  const hasNext = !totalEpisodes || episode < totalEpisodes;
  const base = `/apps/anime-hub/${malId}/episode`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {hasPrev ? (
        <Link href={`${base}/${episode - 1}`} className={buttonClass}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Episode Sebelumnya
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled="true">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Episode Sebelumnya
        </span>
      )}

      <Link href={`/apps/anime-hub/${malId}`} className={buttonClass}>
        <ListVideo className="h-4 w-4" aria-hidden="true" />
        Daftar Episode
      </Link>

      {hasNext ? (
        <Link href={`${base}/${episode + 1}`} className={buttonClass}>
          Episode Berikutnya
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled="true">
          Episode Berikutnya
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}
