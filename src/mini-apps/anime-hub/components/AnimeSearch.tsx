"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Clock, Loader2, Search, Trash2, TrendingUp, X } from "lucide-react";
import {
  filterRecentByQuery,
  getPopularSuggestions,
  highlightParts,
  normalizeSearchQuery,
} from "../utils/search";

interface AnimeSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  searching?: boolean;
  recent?: string[];
  onClearRecent?: () => void;
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((part, index) =>
        part.match ? (
          <mark
            key={index}
            className="rounded-[3px] bg-[var(--yh-accent-soft)] px-0.5 text-[var(--yh-accent-text)]"
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        )
      )}
    </>
  );
}

export default function AnimeSearch({
  value,
  onChange,
  onSubmit,
  searching = false,
  recent = [],
  onClearRecent,
}: AnimeSearchProps) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownId = useId();
  const trimmed = normalizeSearchQuery(value);
  const hasValue = value.length > 0;

  const seen = new Set<string>();
  const unique = (items: string[]) =>
    items.filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  const recentItems = unique(filterRecentByQuery(recent, trimmed, 5));
  const suggestionItems = unique(getPopularSuggestions(trimmed, 5));
  const showRecent = recentItems.length > 0;
  const showSuggestions = suggestionItems.length > 0;
  const showDropdown = open && (showRecent || showSuggestions);

  const pick = (next: string) => {
    onChange(next);
    onSubmit?.(next);
    setOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (trimmed && onSubmit) {
        onSubmit(value);
        setOpen(false);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (hasValue) {
        onChange("");
      } else {
        setOpen(false);
        inputRef.current?.blur();
      }
    }
  };

  return (
    <div className="relative w-full">
      <label htmlFor="anime-search-input" className="sr-only">
        Cari anime
      </label>
      {searching ? (
        <Loader2
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[var(--yh-accent-text)]"
          aria-hidden="true"
        />
      ) : (
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
          aria-hidden="true"
        />
      )}
      <input
        ref={inputRef}
        id="anime-search-input"
        type="search"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        placeholder="Cari judul anime..."
        autoComplete="off"
        enterKeyHint="search"
        aria-busy={searching}
        aria-expanded={showDropdown}
        aria-controls={dropdownId}
        className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-2.5 pl-9 pr-9 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)] focus:outline-2 focus:outline-[var(--yh-accent)] [&::-webkit-search-cancel-button]:appearance-none"
      />
      {hasValue && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            setOpen(true);
            inputRef.current?.focus();
          }}
          aria-label="Hapus pencarian"
          className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {showDropdown && (
        <div
          id={dropdownId}
          className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-80 overflow-y-auto rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-1.5 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          {showRecent && (
            <div>
              <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--yh-text-muted)]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Pencarian terakhir
                </span>
                {onClearRecent && (
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={onClearRecent}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Hapus riwayat
                  </button>
                )}
              </div>
              {recentItems.map((item) => (
                <button
                  key={`recent-${item}`}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pick(item)}
                  className="flex w-full items-center gap-2 rounded-[var(--yh-radius-control)] px-2 py-2 text-left hover:bg-[var(--yh-bg-muted)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--yh-text-muted)]" aria-hidden="true" />
                  <span className="flex-1 truncate text-sm text-[var(--yh-text-primary)]">
                    <HighlightedText text={item} query={trimmed} />
                  </span>
                </button>
              ))}
            </div>
          )}

          {showSuggestions && (
            <div className={showRecent ? "mt-1 border-t border-[var(--yh-border-surface)] pt-1" : undefined}>
              <span className="flex items-center gap-1.5 px-2 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--yh-text-muted)]">
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                Saran judul
              </span>
              {suggestionItems.map((item) => (
                <button
                  key={`suggestion-${item}`}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pick(item)}
                  className="flex w-full items-center gap-2 rounded-[var(--yh-radius-control)] px-2 py-2 text-left hover:bg-[var(--yh-bg-muted)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--yh-text-muted)]" aria-hidden="true" />
                  <span className="flex-1 truncate text-sm text-[var(--yh-text-primary)]">
                    <HighlightedText text={item} query={trimmed} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
