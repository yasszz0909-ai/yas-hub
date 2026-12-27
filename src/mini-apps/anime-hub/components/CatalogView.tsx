"use client";

import { useCallback, useRef, useState } from "react";
import { fetchCatalog } from "../api";
import { useAsyncResource } from "../useAsyncResource";
import AnimeGrid from "./AnimeGrid";
import CatalogFilters, { type CatalogFilterValues } from "./CatalogFilters";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "./Feedback";

const PAGE_SIZE = 24;

interface CatalogViewProps {
  initialStatus?: string;
  initialQuery?: string;
}

export default function CatalogView({
  initialStatus = "",
  initialQuery = "",
}: CatalogViewProps) {
  const [filters, setFilters] = useState<CatalogFilterValues>({
    query: initialQuery,
    genre: "",
    status: initialStatus,
    sort: "title_romaji",
  });
  const filtersRef = useRef(filters);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const loadPage = useCallback(
    () =>
      fetchCatalog({
        query: filters.query || undefined,
        genre: filters.genre || undefined,
        status: filters.status || undefined,
        sort: filters.sort || undefined,
        limit: PAGE_SIZE,
        offset: 0,
      }),
    [filters]
  );

  const { data, loading, error, reload, update } = useAsyncResource(
    loadPage,
    "Gagal memuat katalog anime. Coba lagi."
  );
  const items = data ?? [];
  const hasMore = items.length > 0 && items.length % PAGE_SIZE === 0;

  const handleFilterChange = (patch: Partial<CatalogFilterValues>) => {
    const next = { ...filters, ...patch };
    filtersRef.current = next;
    setFilters(next);
    setMoreError(null);
    reload();
  };

  const handleRetry = () => {
    setMoreError(null);
    reload();
  };

  const loadMore = async () => {
    setLoadingMore(true);
    setMoreError(null);
    try {
      const result = await fetchCatalog({
        query: filters.query || undefined,
        genre: filters.genre || undefined,
        status: filters.status || undefined,
        sort: filters.sort || undefined,
        limit: PAGE_SIZE,
        offset: items.length,
      });
      if (filtersRef.current !== filters) return;
      update((current) => {
        const previous = current ?? [];
        const seen = new Set(previous.map((item) => item.malId));
        return [
          ...previous,
          ...result.filter((item) => !seen.has(item.malId)),
        ];
      });
    } catch {
      if (filtersRef.current === filters) {
        setMoreError("Gagal memuat lebih banyak anime.");
      }
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-5">
      <CatalogFilters filters={filters} onChange={handleFilterChange} />

      {loading && <LoadingBlock label="Memuat katalog..." />}

      {!loading && error && <ErrorBlock message={error} onRetry={handleRetry} />}

      {!loading && !error && items.length === 0 && (
        <EmptyBlock message="Tidak ada anime yang cocok dengan filter." />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Menampilkan {items.length} anime.
          </p>
          <AnimeGrid items={items} />
          {moreError && (
            <p className="text-sm text-amber-600 dark:text-amber-400">{moreError}</p>
          )}
          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-5 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingMore ? "Memuat..." : "Muat Lebih Banyak"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
