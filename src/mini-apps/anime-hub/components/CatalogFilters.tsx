"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { RotateCcw, Search } from "lucide-react";
import { fetchSearchSuggestions } from "../api";
import type { AnimeCatalogItem } from "../types";

export interface CatalogFilterValues {
  query: string;
  genre: string;
  status: string;
  sort: string;
  season: string;
  year: string;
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

const SEASON_OPTIONS = [
  { value: "", label: "Semua Musim" },
  { value: "winter", label: "Musim Dingin" },
  { value: "spring", label: "Musim Semi" },
  { value: "summer", label: "Musim Panas" },
  { value: "fall", label: "Musim Gugur" },
];

const SORT_OPTIONS = [
  { value: "title_romaji", label: "Nama (A-Z)" },
  { value: "-score", label: "Skor Tertinggi" },
  { value: "-year", label: "Tahun Terbaru" },
];

const YEARS = Array.from(
  { length: new Date().getFullYear() + 1 - 1959 },
  (_, index) => new Date().getFullYear() + 1 - index
);

function displayTitle(item: AnimeCatalogItem): string {
  return item.titleIndonesian || item.titleEnglish || item.titleRomaji;
}

export default function CatalogFilters({
  filters,
  onChange,
}: CatalogFiltersProps) {
  const [queryInput, setQueryInput] = useState(filters.query);
  const [suggestions, setSuggestions] = useState<AnimeCatalogItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    const query = queryInput.trim();
    if (query.length < 3) return;

    let active = true;
    const timer = window.setTimeout(() => {
      setLoadingSuggestions(true);
      fetchSearchSuggestions(query, 5)
        .then((items) => {
          if (!active) return;
          setSuggestions(items);
          setShowSuggestions(items.length > 0);
        })
        .catch(() => {
          if (active) setSuggestions([]);
        })
        .finally(() => {
          if (active) setLoadingSuggestions(false);
        });
    }, 450);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [queryInput]);

  const canSuggest = queryInput.trim().length >= 3;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowSuggestions(false);
    onChange({ query: queryInput.trim() });
  };

  const reset = () => {
    setQueryInput("");
    setSuggestions([]);
    setShowSuggestions(false);
    onChange({
      query: "",
      genre: "",
      status: "",
      sort: "title_romaji",
      season: "",
      year: "",
    });
  };

  return (
    <form onSubmit={submit} className="ah-filter-panel space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="anime-search" className="sr-only">
            Cari anime
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
            aria-hidden="true"
          />
          <input
            id="anime-search"
            type="search"
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            onFocus={() => {
              if (suggestions.length > 0) setShowSuggestions(true);
            }}
            onBlur={() => {
              window.setTimeout(() => setShowSuggestions(false), 120);
            }}
            placeholder="Cari judul anime..."
            autoComplete="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showSuggestions && canSuggest}
            aria-controls="anime-search-suggestions"
            className="ah-field w-full py-2 pl-9 pr-3"
          />

          {canSuggest && showSuggestions && suggestions.length > 0 && (
            <div
              id="anime-search-suggestions"
              className="ah-suggestions"
              role="listbox"
              aria-label="Saran pencarian anime"
            >
              {suggestions.map((item) => (
                <Link
                  key={item.malId}
                  href={`/apps/anime-hub/${item.malId}`}
                  role="option"
                  aria-selected="false"
                  className="ah-suggestion"
                  onClick={() => setShowSuggestions(false)}
                >
                  {item.posterUrl ? (
                    <img
                      src={item.posterUrl}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="ah-suggestion-placeholder" aria-hidden="true" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-[var(--yh-text-primary)]">
                      {displayTitle(item)}
                    </span>
                    <span className="block text-xs text-[var(--yh-text-muted)]">
                      {[item.year, item.status].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <button type="submit" className="ah-btn ah-btn-primary sm:w-auto">
          <Search className="h-4 w-4" aria-hidden="true" />
          Cari
        </button>
      </div>

      {loadingSuggestions && queryInput.trim().length >= 3 && (
        <p className="text-xs text-[var(--yh-text-muted)]" role="status">
          Mencari saran judul...
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Filter genre"
          value={filters.genre}
          onChange={(event) => onChange({ genre: event.target.value })}
          className="ah-field w-full px-3 sm:w-auto"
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
          className="ah-field w-full px-3 sm:w-auto"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter musim"
          value={filters.season}
          onChange={(event) => onChange({ season: event.target.value })}
          className="ah-field w-full px-3 sm:w-auto"
        >
          {SEASON_OPTIONS.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter tahun"
          value={filters.year}
          onChange={(event) => onChange({ year: event.target.value })}
          className="ah-field w-full px-3 sm:w-auto"
        >
          <option value="">Semua Tahun</option>
          {YEARS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>

        <select
          aria-label="Urutkan"
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value })}
          className="ah-field w-full px-3 sm:w-auto"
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
          className="ah-btn ah-btn-soft"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>
    </form>
  );
}
