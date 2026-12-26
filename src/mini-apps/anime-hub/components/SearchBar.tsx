"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import Link from "next/link";

interface SearchBarProps {
  onSearch: (query: string) => void;
}

export default function SearchBar({ onSearch }: SearchBarProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mb-6 w-full max-w-md">
      <div className="relative w-full">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari anime sub Indo..."
          className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-input-bg)] px-3.5 py-2.5 pl-10 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)]"
        />
        {query.trim() && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--yh-text-muted)] hover:text-[var(--yh-accent-text)]"
          >
            <span className="sr-only">Hapus</span>
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>
    </form>
  );
}
