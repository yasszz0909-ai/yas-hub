"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Play, Sparkles, TrendingUp } from "lucide-react";
import AnimeCard from "../components/AnimeCard";
import AnimeFilters from "../components/AnimeFilters";
import AnimeSearch from "../components/AnimeSearch";
import AnimeSkeleton from "../components/AnimeSkeleton";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import {
  fetchPopularAnime,
  fetchRecentAnime,
  fetchTrendingAnime,
  hasActiveFilters,
  searchAnime,
} from "../services/metadata-service";
import type { Anime, AnimeListFilters, AnimeListResult } from "../types";
import { getStreamingStatusForAnime } from "../catalog/playable-catalog";

interface ExplorePageProps {
  onSelectAnime: (anime: Anime) => void;
}

type SectionState = {
  status: "loading" | "ready" | "error";
  items: Anime[];
  error?: string;
};

const initialSection: SectionState = { status: "loading", items: [] };

function SectionError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200"
    >
      <span className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        {message}
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-[var(--yh-radius-control)] border border-current px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
      >
        Coba Lagi
      </button>
    </div>
  );
}

export default function ExplorePage({ onSelectAnime }: ExplorePageProps) {
  const [queryInput, setQueryInput] = useState("");
  const debouncedQuery = useDebouncedValue(queryInput, 450);
  const [filters, setFilters] = useState<AnimeListFilters>({ genre: "", status: "", year: "" });
  const [page, setPage] = useState(1);

  const [trending, setTrending] = useState<SectionState>(initialSection);
  const [popular, setPopular] = useState<SectionState>(initialSection);
  const [recent, setRecent] = useState<SectionState>(initialSection);
  const [reloadToken, setReloadToken] = useState(0);
  const [searchRetryToken, setSearchRetryToken] = useState(0);
  const [searchState, setSearchState] = useState<{
    key: string;
    status: "ready" | "error";
    result: AnimeListResult | null;
    error?: string;
  } | null>(null);

  const effectiveFilters: AnimeListFilters = useMemo(
    () => ({
      query: debouncedQuery.trim() || undefined,
      genre: filters.genre || undefined,
      status: filters.status || undefined,
      year: filters.year || undefined,
    }),
    [debouncedQuery, filters.genre, filters.status, filters.year]
  );

  const isSearching = hasActiveFilters(effectiveFilters);

  const retrySections = () => {
    setTrending(initialSection);
    setPopular(initialSection);
    setRecent(initialSection);
    setReloadToken((n) => n + 1);
  };

  useEffect(() => {
    let active = true;

    fetchTrendingAnime()
      .then((res) => {
        if (active) setTrending({ status: "ready", items: res.items.slice(0, 10) });
      })
      .catch(() => {
        if (active)
          setTrending({
            status: "error",
            items: [],
            error: "Gagal memuat anime trending dari AniList dan Jikan.",
          });
      });

    fetchPopularAnime()
      .then((res) => {
        if (active) setPopular({ status: "ready", items: res.items.slice(0, 8) });
      })
      .catch(() => {
        if (active)
          setPopular({
            status: "error",
            items: [],
            error: "Gagal memuat anime populer.",
          });
      });

    fetchRecentAnime()
      .then((res) => {
        if (active) setRecent({ status: "ready", items: res.items.slice(0, 8) });
      })
      .catch(() => {
        if (active)
          setRecent({
            status: "error",
            items: [],
            error: "Gagal memuat rilis terbaru.",
          });
      });

    return () => {
      active = false;
    };
  }, [reloadToken]);

  const currentSearchKey = isSearching
    ? JSON.stringify([effectiveFilters, page, searchRetryToken])
    : "";

  useEffect(() => {
    if (!isSearching) return;
    let active = true;
    const key = JSON.stringify([effectiveFilters, page, searchRetryToken]);
    searchAnime(effectiveFilters, page)
      .then((result) => {
        if (active) setSearchState({ key, status: "ready", result });
      })
      .catch((error) => {
        if (!active) return;
        setSearchState({
          key,
          status: "error",
          result: null,
          error:
            error instanceof Error
              ? error.message
              : "Gagal mencari anime. Periksa koneksi lalu coba lagi.",
        });
      });
    return () => {
      active = false;
    };
  }, [isSearching, effectiveFilters, page, searchRetryToken]);

  const activeSearch = searchState && searchState.key === currentSearchKey ? searchState : null;
  const searchLoading = isSearching && !activeSearch;

  const heroAnime = trending.items[0];
  const heroStreaming = heroAnime ? getStreamingStatusForAnime(heroAnime) : "unavailable";

  return (
    <div className="space-y-8">
      {/* Search + filters */}
      <section aria-label="Pencarian dan filter anime" className="space-y-3">
        <AnimeSearch
          value={queryInput}
          onChange={(value) => {
            setQueryInput(value);
            setPage(1);
          }}
        />
        <AnimeFilters
          filters={filters}
          onChange={(next) => {
            setFilters(next);
            setPage(1);
          }}
          onReset={() => {
            setFilters({ genre: "", status: "", year: "" });
            setPage(1);
          }}
        />
        {queryInput.trim() && queryInput !== debouncedQuery && (
          <p className="text-xs text-[var(--yh-text-muted)]" role="status">
            Mencari setelah Anda berhenti mengetik...
          </p>
        )}
      </section>

      {isSearching ? (
        <section aria-labelledby="anime-search-results-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="anime-search-results-heading"
              className="text-lg font-semibold text-[var(--yh-text-primary)]"
            >
              Hasil Pencarian
            </h2>
            {activeSearch?.result && (
              <span className="text-xs text-[var(--yh-text-muted)]">
                Halaman {activeSearch.result.page} · Sumber:{" "}
                {activeSearch.result.source === "anilist" ? "AniList" : "Jikan"}
              </span>
            )}
          </div>

          {searchLoading && <AnimeSkeleton count={8} />}

          {activeSearch?.status === "error" && (
            <SectionError
              message={activeSearch.error || "Gagal mencari anime."}
              onRetry={() => setSearchRetryToken((n) => n + 1)}
            />
          )}

          {activeSearch?.status === "ready" && activeSearch.result && (
            <>
              {activeSearch.result.items.length === 0 ? (
                <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-8 text-center">
                  <p className="text-sm text-[var(--yh-text-secondary)]">
                    Tidak ada anime yang cocok dengan pencarian atau filter ini.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {activeSearch.result.items.map((anime) => (
                    <AnimeCard
                      key={`${anime.provider}:${anime.id}`}
                      anime={anime}
                      onSelect={onSelectAnime}
                    />
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Sebelumnya
                </button>
                <span className="text-xs text-[var(--yh-text-muted)]" aria-live="polite">
                  Halaman {page}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!activeSearch.result.hasNextPage}
                  className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </section>
      ) : (
        <>
          {/* Hero */}
          {trending.status === "loading" && (
            <div className="h-56 animate-pulse rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-muted)]/70 sm:h-72" />
          )}
          {trending.status === "error" && (
            <SectionError message={trending.error || "Gagal memuat anime trending."} onRetry={retrySections} />
          )}
          {trending.status === "ready" && heroAnime && (
            <section
              aria-labelledby="anime-hero-heading"
              className="relative overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)]"
            >
              {heroAnime.bannerImage || heroAnime.coverImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={heroAnime.bannerImage || heroAnime.coverImage}
                  alt={`Gambar sampul ${heroAnime.title}`}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="eager"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/30" />
              <div className="relative flex flex-col gap-3 p-5 text-white sm:p-7">
                <span className="inline-flex w-fit items-center gap-1 rounded-[var(--yh-radius-pill)] bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                  <Sparkles className="h-3 w-3" aria-hidden="true" /> Trending Minggu Ini
                </span>
                <h2 id="anime-hero-heading" className="text-xl font-bold sm:text-2xl">
                  {heroAnime.title}
                </h2>
                <p className="line-clamp-2 max-w-2xl text-sm text-slate-200">
                  {heroAnime.synopsis || "Sinopsis belum tersedia."}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectAnime(heroAnime)}
                    className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Lihat Detail
                  </button>
                  {heroStreaming === "available" && (
                    <span className="inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] bg-emerald-500 px-3 py-1 text-xs font-semibold">
                      <Play className="h-3 w-3" aria-hidden="true" /> Streaming Tersedia
                    </span>
                  )}
                  {heroStreaming !== "available" && (
                    <span className="inline-flex items-center rounded-[var(--yh-radius-pill)] bg-white/15 px-3 py-1 text-xs font-medium">
                      Belum tersedia untuk streaming
                    </span>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Trending */}
          <section aria-labelledby="anime-trending-heading" className="space-y-3">
            <h2
              id="anime-trending-heading"
              className="flex items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)]"
            >
              <TrendingUp className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Trending
            </h2>
            {trending.status === "loading" && <AnimeSkeleton count={5} />}
            {trending.status === "ready" && trending.items.length === 0 && (
              <p className="text-sm text-[var(--yh-text-secondary)]">Belum ada data trending.</p>
            )}
            {trending.status === "ready" && trending.items.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {trending.items.slice(1).map((anime) => (
                  <AnimeCard
                    key={`${anime.provider}:${anime.id}`}
                    anime={anime}
                    onSelect={onSelectAnime}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Popular */}
          <section aria-labelledby="anime-popular-heading" className="space-y-3">
            <h2
              id="anime-popular-heading"
              className="text-lg font-semibold text-[var(--yh-text-primary)]"
            >
              Populer
            </h2>
            {popular.status === "loading" && <AnimeSkeleton count={4} />}
            {popular.status === "error" && (
              <SectionError message={popular.error || "Gagal memuat anime populer."} onRetry={retrySections} />
            )}
            {popular.status === "ready" && popular.items.length === 0 && (
              <p className="text-sm text-[var(--yh-text-secondary)]">Belum ada data populer.</p>
            )}
            {popular.status === "ready" && popular.items.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {popular.items.map((anime) => (
                  <AnimeCard
                    key={`${anime.provider}:${anime.id}`}
                    anime={anime}
                    onSelect={onSelectAnime}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Recently released */}
          <section aria-labelledby="anime-recent-heading" className="space-y-3">
            <h2
              id="anime-recent-heading"
              className="text-lg font-semibold text-[var(--yh-text-primary)]"
            >
              Rilis Terbaru
            </h2>
            {recent.status === "loading" && <AnimeSkeleton count={4} />}
            {recent.status === "error" && (
              <SectionError message={recent.error || "Gagal memuat rilis terbaru."} onRetry={retrySections} />
            )}
            {recent.status === "ready" && recent.items.length === 0 && (
              <p className="text-sm text-[var(--yh-text-secondary)]">Belum ada data rilis terbaru.</p>
            )}
            {recent.status === "ready" && recent.items.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {recent.items.map((anime) => (
                  <AnimeCard
                    key={`${anime.provider}:${anime.id}`}
                    anime={anime}
                    onSelect={onSelectAnime}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <p className="text-xs text-[var(--yh-text-muted)]">
        Metadata anime berasal dari AniList GraphQL API (utama) dan Jikan API (cadangan). Untuk
        streaming, AnimeHub hanya menautkan sumber YouTube resmi yang sudah diverifikasi. Listing
        katalog tidak berarti sebuah judul dapat ditonton.
      </p>
    </div>
  );
}
