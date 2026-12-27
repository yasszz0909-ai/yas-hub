"use client";

import AnimeCard from "./AnimeCard";

interface AnimeGridProps {
  items: Array<{
    malId: number;
    titleRomaji: string;
    titleEnglish?: string;
    posterUrl?: string;
    score?: number;
    hasYoutube?: boolean;
    watchable?: boolean;
    year?: number;
    episodes?: number;
    status?: string;
  }>;
  emptyMessage?: string;
}

export default function AnimeGrid({
  items,
  emptyMessage = "Tidak ada anime yang ditemukan.",
}: AnimeGridProps) {
  if (items.length === 0) {
    return <div className="ah-state">{emptyMessage}</div>;
  }

  return (
    <div className="ah-catalog-grid">
      {items.map((item) => (
        <AnimeCard
          key={item.malId}
          malId={item.malId}
          titleRomaji={item.titleRomaji}
          titleEnglish={item.titleEnglish}
          posterUrl={item.posterUrl}
          score={item.score}
          hasYoutube={item.hasYoutube}
          watchable={item.watchable}
          year={item.year}
          episodes={item.episodes}
          status={item.status}
        />
      ))}
    </div>
  );
}
