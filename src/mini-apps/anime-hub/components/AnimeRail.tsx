import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { AnimeCatalogItem } from "../types";
import AnimeCard from "./AnimeCard";

interface AnimeRailProps {
  title: string;
  items: AnimeCatalogItem[];
  href?: string;
  kicker?: string;
}

export default function AnimeRail({
  title,
  items,
  href,
  kicker = "Koleksi",
}: AnimeRailProps) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-1">
      <div className="ah-section-header">
        <div>
          <span className="ah-section-kicker">{kicker}</span>
          <h2 className="ah-section-heading">{title}</h2>
        </div>
        {href && (
          <Link href={href} className="ah-section-link">
            Lihat semua
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="ah-rail">
        {items.map((item) => (
          <AnimeCard
            key={item.malId}
            malId={item.malId}
            titleRomaji={item.titleRomaji}
            titleEnglish={item.titleEnglish}
            posterUrl={item.posterUrl}
            score={item.score}
            watchable={item.watchable}
            year={item.year}
            episodes={item.episodes}
            status={item.status}
          />
        ))}
      </div>
    </section>
  );
}
