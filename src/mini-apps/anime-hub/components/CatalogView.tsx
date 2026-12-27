"use client";

import { useCallback, useRef, useState } from "react";
import { fetchCatalogPage, recordAnimeEvent } from "../api";
import { useAsyncResource } from "../useAsyncResource";
import AnimeGrid from "./AnimeGrid";
import AnimeHubNav from "./AnimeHubNav";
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
    season: "",
    year: "",
  });
  const filtersRef = useRef(filters);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const loadPage = useCallback(
    () =>
      fetchCatalogPage({
        query: filters.query || undefined,
        genre: filters.genre || undefined,
        status: filters.status || undefined,
        sort: filters.sort || undefined,
        season: filters.season || undefined,
        year: filters.year ? Number(filters.year) : undefined,
        limit: PAGE_SIZE,
        offset: 0,
      }),
    [filters]
  );

  const { data, loading, error, reload, update } = useAsyncResource(
    loadPage,
    "Gagal memuat katalog anime. Coba lagi."
  );
  const items = data?.items ?? [];
  const total = data?.total ?? items.length;
  const hasMore = items.length > 0 && items.length < total;

  const handleFilterChange = (patch: Partial<CatalogFilterValues>) => {
    const next = { ...filters, ...patch };
    filtersRef.current = next;
    setFilters(next);
    setMoreError(null);
    if (patch.query !== undefined) {
      recordAnimeEvent("search");
    }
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
      const result = await fetchCatalogPage({
        query: filters.query || undefined,
        genre: filters.genre || undefined,
        status: filters.status || undefined,
        sort: filters.sort || undefined,
        season: filters.season || undefined,
        year: filters.year ? Number(filters.year) : undefined,
        limit: PAGE_SIZE,
        offset: items.length,
      });
      if (filtersRef.current !== filters) return;
      update((current) => {
        const previous = current ?? { items: [], total: 0 };
        const seen = new Set(previous.items.map((item) => item.malId));
        return {
          items: [
            ...previous.items,
            ...result.items.filter((item) => !seen.has(item.malId)),
          ],
          total: result.total,
        };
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
    <div className="space-y-6">
      <AnimeHubNav />

      <header>
        <span className="ah-section-kicker">Penelusuran</span>
        <h2 className="ah-section-heading">Jelajahi Katalog</h2>
        <p className="ah-section-subtitle">
          Cari judul, saring berdasarkan genre dan status, lalu urutkan
          sesuai selera menontonmu.
        </p>
      </header>

      <CatalogFilters filters={filters} onChange={handleFilterChange} />

      {loading && <LoadingBlock label="Memuat katalog..." />}

      {!loading && error && <ErrorBlock message={error} onRetry={handleRetry} />}

      {!loading && !error && items.length === 0 && (
        <EmptyBlock message="Tidak ada anime yang cocok dengan filter." />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="ah-result-summary">
            <p aria-live="polite">Menampilkan {items.length} dari {total} judul anime.</p>
          </div>

          <AnimeGrid items={items} />

          {moreError && (
            <p className="ah-state ah-state-error" role="alert">
              {moreError}
            </p>
          )}

          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
                className="ah-btn ah-btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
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
