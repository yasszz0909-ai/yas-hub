"use client";

import { useState, type FormEvent } from "react";
import { RotateCcw, Search } from "lucide-react";

export interface CatalogFilterValues {
  query: string;
  genre: string;
  status: string;
  sort: string;
}

interface CatalogFiltersProps {
  filters: CatalogFilterValues;
  onChange: (patch: Partial<CatalogFilterValues>) => void;
}

const GENRES = [
  "",
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
];

const STATUS_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "airing", label: "Sedang Tayang" },
  { value: "completed", label: "Selesai" },
  { value: "upcoming", label: "Akan Tayang" },
];

const SORT_OPTIONS = [
  { value: "title_romaji", label: "Nama (A-Z)" },
  { value: "-score", label: "Skor Tertinggi" },
  { value: "-year", label: "Tahun Terbaru" },
];

const selectClass =
  "rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]";

export default function CatalogFilters({
  filters,
  onChange,
}: CatalogFiltersProps) {
  const [queryInput, setQueryInput] = useState(filters.query);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onChange({ query: queryInput.trim() });
  };

  const reset = () => {
    setQueryInput("");
    onChange({ query: "", genre: "", status: "", sort: "title_romaji" });
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)]"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Cari anime</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder="Cari judul anime..."
            className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-input-bg)] py-2 pl-9 pr-3 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
          />
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          Cari
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Filter genre"
          value={filters.genre}
          onChange={(event) => onChange({ genre: event.target.value })}
          className={selectClass}
        >
          {GENRES.map((genre) => (
            <option key={genre || "all"} value={genre}>
              {genre || "Semua Genre"}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter status"
          value={filters.status}
          onChange={(event) => onChange({ status: event.target.value })}
          className={selectClass}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Urutkan"
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value })}
          className={selectClass}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-3 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>
    </form>
  );
}
