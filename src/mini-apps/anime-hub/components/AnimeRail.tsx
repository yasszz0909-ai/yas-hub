import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { AnimeCatalogItem } from "../types";
import AnimeCard from "./AnimeCard";

interface AnimeRailProps {
  title: string;
  items: AnimeCatalogItem[];
  href?: string;
}

export default function AnimeRail({ title, items, href }: AnimeRailProps) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[var(--yh-text-primary)]">{title}</h2>
        {href && (
          <Link
            href={href}
            className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            Lihat semua
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {items.map((item) => (
          <div key={item.malId} className="w-36 shrink-0 sm:w-40">
            <AnimeCard
              malId={item.malId}
              titleRomaji={item.titleRomaji}
              titleEnglish={item.titleEnglish}
              posterUrl={item.posterUrl}
              score={item.score}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
