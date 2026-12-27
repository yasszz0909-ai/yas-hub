import type { AnimeCatalogItem } from "../types";
import { formatCatalogStatus } from "../format";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="ah-fact-label">{label}</dt>
      <dd className="ah-fact-value">{value}</dd>
    </div>
  );
}

export default function FactsTable({ item }: { item: AnimeCatalogItem }) {
  const season = item.season
    ? `${item.season.charAt(0).toUpperCase()}${item.season.slice(1)}${item.year ? ` ${item.year}` : ""}`
    : item.year
      ? String(item.year)
      : "-";

  return (
    <section className="ah-panel">
      <p className="ah-section-kicker">Fakta</p>
      <h3 className="ah-panel-title mt-1">Informasi</h3>

      <dl className="ah-fact-grid mt-4">
        <Fact label="Skor" value={item.score ? item.score.toFixed(1) : "-"} />
        <Fact label="Status" value={formatCatalogStatus(item.status)} />
        <Fact
          label="Total Episode"
          value={item.episodes ? String(item.episodes) : "Belum diketahui"}
        />
        <Fact label="Musim" value={season} />
        <Fact
          label="Studio"
          value={item.studios.length > 0 ? item.studios.join(", ") : "-"}
        />
      </dl>

      {item.genres.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {item.genres.map((genre) => (
            <span key={genre} className="ah-chip">
              {genre}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
