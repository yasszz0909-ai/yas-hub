import type { AnimeCatalogItem } from "../types";
import { formatCatalogStatus } from "../format";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-[var(--yh-text-muted)]">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-[var(--yh-text-primary)]">{value}</dd>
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
    <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
      <h3 className="mb-3 text-base font-semibold text-[var(--yh-text-primary)]">
        Informasi
      </h3>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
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
            <span
              key={genre}
              className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-2 py-0.5 text-xs text-[var(--yh-text-secondary)]"
            >
              {genre}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
