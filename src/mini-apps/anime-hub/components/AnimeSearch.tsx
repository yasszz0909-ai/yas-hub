"use client";

import { Search, X } from "lucide-react";

interface AnimeSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export default function AnimeSearch({ value, onChange }: AnimeSearchProps) {
  return (
    <div className="relative w-full">
      <label htmlFor="anime-search-input" className="sr-only">
        Cari anime
      </label>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
        aria-hidden="true"
      />
      <input
        id="anime-search-input"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Cari judul anime..."
        autoComplete="off"
        className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-2.5 pl-9 pr-9 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Hapus pencarian"
          className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
