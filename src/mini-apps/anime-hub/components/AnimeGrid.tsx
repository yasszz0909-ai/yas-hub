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
  }>;
  emptyMessage?: string;
}

export default function AnimeGrid({
  items,
  emptyMessage = "Tidak ada anime yang ditemukan.",
}: AnimeGridProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-[var(--yh-text-secondary)]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((item) => (
        <AnimeCard
          key={item.malId}
          malId={item.malId}
          titleRomaji={item.titleRomaji}
          titleEnglish={item.titleEnglish}
          posterUrl={item.posterUrl}
          score={item.score}
          hasYoutube={item.hasYoutube}
        />
      ))}
    </div>
  );
}
