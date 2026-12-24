"use client";

import { RotateCcw } from "lucide-react";
import type { AnimeListFilters } from "../types";

export const ANIME_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
] as const;

const CURRENT_YEAR = new Date().getFullYear();
const YEARS: number[] = [];
for (let y = CURRENT_YEAR; y >= CURRENT_YEAR - 35; y -= 1) YEARS.push(y);

interface AnimeFiltersProps {
  filters: AnimeListFilters;
  onChange: (next: AnimeListFilters) => void;
  onReset: () => void;
}

const selectClass =
  "w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]";

export default function AnimeFilters({ filters, onChange, onReset }: AnimeFiltersProps) {
  const hasAny = Boolean(filters.genre || filters.status || filters.year);

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
      <div className="min-w-0">
        <label htmlFor="anime-filter-genre" className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
          Genre
        </label>
        <select
          id="anime-filter-genre"
          value={filters.genre ?? ""}
          onChange={(e) => onChange({ ...filters, genre: e.target.value })}
          className={selectClass}
        >
          <option value="">Semua Genre</option>
          {ANIME_GENRES.map((genre) => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-0">
        <label htmlFor="anime-filter-status" className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
          Status
        </label>
        <select
          id="anime-filter-status"
          value={filters.status ?? ""}
          onChange={(e) =>
            onChange({ ...filters, status: e.target.value as AnimeListFilters["status"] })
          }
          className={selectClass}
        >
          <option value="">Semua Status</option>
          <option value="ongoing">Sedang Tayang</option>
          <option value="completed">Selesai</option>
        </select>
      </div>

      <div className="min-w-0">
        <label htmlFor="anime-filter-year" className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
          Tahun Rilis
        </label>
        <select
          id="anime-filter-year"
          value={filters.year ? String(filters.year) : ""}
          onChange={(e) =>
            onChange({ ...filters, year: e.target.value ? Number(e.target.value) : "" })
          }
          className={selectClass}
        >
          <option value="">Semua Tahun</option>
          {YEARS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      <div className="flex min-w-0 items-end">
        <button
          type="button"
          onClick={onReset}
          disabled={!hasAny}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset Filter
        </button>
      </div>
    </div>
  );
}
