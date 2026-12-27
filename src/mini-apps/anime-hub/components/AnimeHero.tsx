import Link from "next/link";
import { Play, Star } from "lucide-react";
import type { AnimeCatalogItem } from "../types";
import { formatCatalogStatus } from "../format";

export default function AnimeHero({ item }: { item: AnimeCatalogItem }) {
  const backdropUrl = item.posterUrlLarge || item.posterUrl;

  return (
    <section className="ah-hero" aria-labelledby={`anime-hero-${item.malId}`}>
      {backdropUrl && (
        <img
          src={backdropUrl}
          alt=""
          aria-hidden="true"
          className="ah-hero-media"
          fetchPriority="high"
        />
      )}
      <div className="ah-hero-wash" aria-hidden="true" />

      <div className="ah-hero-inner">
        <div className="ah-hero-poster">
          {item.posterUrl ? (
            <img
              src={item.posterUrl}
              alt={item.titleRomaji}
              loading="eager"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-2 text-center text-xs text-white/60">
              Tanpa poster
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className="ah-kicker">Sorotan</p>
          <h2 id={`anime-hero-${item.malId}`} className="ah-hero-title">
            {item.titleRomaji}
          </h2>

          <div className="ah-hero-meta">
            {item.score ? (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-current text-amber-400" aria-hidden="true" />
                {item.score.toFixed(1)}
              </span>
            ) : null}
            {item.status && <span>{formatCatalogStatus(item.status)}</span>}
            {item.year && <span>{item.year}</span>}
            {item.episodes ? <span>{item.episodes} episode</span> : null}
          </div>

          {item.genres.length > 0 && (
            <div className="ah-hero-chips">
              {item.genres.slice(0, 5).map((genre) => (
                <span key={genre} className="ah-chip">
                  {genre}
                </span>
              ))}
            </div>
          )}

          {item.synopsis && <p className="ah-hero-copy">{item.synopsis}</p>}

          <div className="ah-hero-actions">
            <Link
              href={`/apps/anime-hub/${item.malId}`}
              className="ah-btn ah-btn-primary"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Lihat Detail
            </Link>
            {item.watchable && (
              <Link
                href={`/apps/anime-hub/${item.malId}/episode/1`}
                className="ah-btn ah-btn-inverse"
              >
                Episode 1
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
