"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Calendar, Clock, Globe, Play, Sparkles, Star, TrendingUp, Tv } from "lucide-react";
import AnimeCard from "../components/AnimeCard";
import AnimeFilters from "../components/AnimeFilters";
import AnimeSearch from "../components/AnimeSearch";
import AnimeSkeleton from "../components/AnimeSkeleton";
import PersonalRecommendations from "../components/PersonalRecommendations";
import ReleaseSchedule from "../components/ReleaseSchedule";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useLibrary } from "../hooks/useLibrary";
import {
  fetchCatalogAnime,
  fetchTrendingAnime,
  fetchPopularAnime,
  fetchOngoingAnime,
  fetchRecentAnime,
  searchAnime,
  type AnimeListResult,
} from "../services/metadata-service";
import { getPlayableEntry } from "../catalog/playable-catalog";
import { fetchAnimeDetail } from "../services/metadata-service";
import { loadResumeEntries } from "../services/resume-storage";
import { searchArchiveAnime, type ArchiveAnime } from "../providers/streaming/internet-archive";
import type { Anime, AnimeDetail, AnimeListFilters, MetadataProvider, PlayableAnime } from "../types";
import { appendUniqueAnime } from "../services/metadata-merge";

interface ExplorePageProps {
  onSelectAnime: (anime: Anime) => void;
  onWatch?: (anime: AnimeDetail, playable?: PlayableAnime) => void;
  onOpenSeason?: () => void;
}

type CatalogState = {
  status: "loading" | "ready" | "error";
  items: Anime[];
  error?: string;
  page: number;
  hasNextPage: boolean;
  sources?: MetadataProvider[];
};

const METADATA_SOURCE_LABELS: Record<MetadataProvider, string> = {
  anilist: "AniList",
  jikan: "Jikan",
  kitsu: "Kitsu",
  tmdb: "TMDB",
};

type FreeWatchState = {
  status: "loading" | "ready" | "error";
  items: ArchiveAnime[];
  error?: string;
};

type ListKind = "trending" | "popular" | "ongoing" | "completed" | "recent";

const LIST_LABELS: Record<ListKind, string> = {
  trending: "Trending",
  popular: "Populer",
  ongoing: "Sedang Tayang",
  completed: "Selesai",
  recent: "Baru Ditambahkan",
};

const LIST_ORDER: ListKind[] = ["trending", "popular", "ongoing", "completed", "recent"];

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

export default function ExplorePage({ onSelectAnime, onWatch, onOpenSeason }: ExplorePageProps) {
  const [queryInput, setQueryInput] = useState("");
  const debouncedQuery = useDebouncedValue(queryInput, 450);
  const [filters, setFilters] = useState<AnimeListFilters>({ genre: "", status: "", year: "" });
  const [listKind, setListKind] = useState<ListKind>("trending");
  const [streamingOnly, setStreamingOnly] = useState(false);
  const [catalog, setCatalog] = useState<CatalogState>({
    status: "loading",
    items: [],
    page: 1,
    hasNextPage: false,
  });
  const [freeWatch, setFreeWatch] = useState<FreeWatchState>({
    status: "loading",
    items: [],
    error: undefined,
  });
  const [reloadToken, setReloadToken] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const hasActiveFilters = Boolean(
    debouncedQuery.trim() || filters.genre || filters.status || filters.year || streamingOnly
  );

  const fetchCatalog = useCallback(async (page: number, append: boolean) => {
    let result: AnimeListResult;
    try {
      if (append) setLoadingMore(true);
      const q = debouncedQuery.trim();

      // Mode hanya streaming: pakai endpoint yang memindai katalog AniList dan
      // hanya mengembalikan judul yang cocok dengan sumber Sub Indo aktif.
      if (streamingOnly) {
        const params = new URLSearchParams({ page: String(page), kind: listKind });
        if (q) params.set("query", q);
        if (filters.genre) params.set("genre", filters.genre);
        if (filters.status) params.set("status", filters.status);
        if (typeof filters.year === "number") params.set("year", String(filters.year));
        const response = await fetch(`/api/anime-hub/streaming-catalog?${params.toString()}`);
        if (!response.ok) {
          throw new Error(`Gagal memuat katalog streaming (HTTP ${response.status})`);
        }
        const data = (await response.json()) as {
          items: Anime[];
          nextPage: number;
          hasNextPage: boolean;
        };
        setCatalog((prev) => ({
          status: "ready",
          items: append ? appendUniqueAnime(prev.items, data.items) : data.items,
          page: data.nextPage,
          hasNextPage: data.hasNextPage,
          sources: ["anilist"],
        }));
        return;
      }

      const serverFilters = {
        query: q || undefined,
        genre: filters.genre || undefined,
        status: filters.status || undefined,
        year: typeof filters.year === "number" ? filters.year : undefined,
      };
      if (q) {
        result = await searchAnime(serverFilters, page, 24);
      } else if (filters.genre || filters.status || typeof filters.year === "number") {
        result = await fetchCatalogAnime("POPULARITY_DESC", page, 24, serverFilters);
      } else {
        switch (listKind) {
          case "popular":
            result = await fetchPopularAnime(page, 24);
            break;
          case "ongoing":
            result = await fetchOngoingAnime(page, 24);
            break;
          case "completed":
            result = await fetchCatalogAnime("POPULARITY_DESC", page, 24, { status: "completed" });
            break;
          case "recent":
            result = await fetchRecentAnime(undefined, page, 24);
            break;
          case "trending":
          default:
            result = await fetchTrendingAnime(page, 24);
            break;
        }
      }

      const items = result.items;
      setCatalog((prev) => ({
        status: "ready",
        items: append ? appendUniqueAnime(prev.items, items) : items,
        page,
        hasNextPage: result.hasNextPage,
        sources: append
          ? Array.from(new Set([...(prev.sources ?? []), ...(result.sources ?? [result.source])]))
          : (result.sources ?? [result.source]),
      }));
    } catch (error) {
      if (append) {
        setCatalog((prev) => ({ ...prev, status: "ready" }));
      } else {
        setCatalog((prev) => ({
          ...prev,
          status: "error",
          error:
            error instanceof Error
              ? `Gagal memuat metadata: ${error.message}`
              : "Gagal memuat metadata.",
        }));
      }
    } finally {
      if (append) setLoadingMore(false);
    }
  }, [listKind, streamingOnly, debouncedQuery, filters.genre, filters.status, filters.year]);

  useEffect(() => {
    void fetchCatalog(1, false);
  }, [listKind, streamingOnly, debouncedQuery, filters.genre, filters.status, filters.year, fetchCatalog]);

  const loadMore = useCallback(() => {
    if (!catalog.hasNextPage || loadingMore) return;
    void fetchCatalog(catalog.page + 1, true);
  }, [catalog.hasNextPage, catalog.page, fetchCatalog, loadingMore]);

  const retry = useCallback(() => {
    setCatalog({ status: "loading", items: [], page: 1, hasNextPage: false });
    void fetchCatalog(1, false);
  }, [fetchCatalog]);

  useEffect(() => {
    let active = true;
    searchArchiveAnime({ page: 1, rows: 12 })
      .then((res) => {
        if (!active) return;
        setFreeWatch({ status: "ready", items: res.items });
      })
      .catch((error) => {
        if (!active) return;
        setFreeWatch({
          status: "error",
          items: [],
          error: error instanceof Error ? error.message : "Gagal memuat katalog gratis.",
        });
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  const lib = useLibrary();
  const localResume = loadResumeEntries().filter((item) => item.positionSeconds > 0);
  const continueWatching = (lib.user
    ? lib.library.history.filter((item) => item.positionSeconds && item.positionSeconds > 0)
    : localResume
  ).slice(0, 8) as any[];

  const visibleItems = catalog.items;
  const isLoadingMore = loadingMore;
  const heroAnime = visibleItems[0];

  return (
    <div className="space-y-8">
      {/* Search + filters + streaming toggle */}
      <section aria-label="Pencarian dan filter katalog anime" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-2">
            <AnimeSearch value={queryInput} onChange={setQueryInput} />
            <AnimeFilters
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters({ genre: "", status: "", year: "" })}
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={streamingOnly}
              onChange={(e) => setStreamingOnly(e.target.checked)}
              className="rounded border-[var(--yh-border-surface)] text-[var(--yh-accent)] focus:ring-[var(--yh-accent)]"
            />
            <span className="text-xs font-medium text-[var(--yh-text-secondary)]">
              Hanya streaming tersedia
            </span>
          </label>
          {queryInput.trim() && queryInput !== debouncedQuery && (
            <p className="text-xs text-[var(--yh-text-muted)]" role="status">
              Mencari setelah Anda berhenti mengetik…
            </p>
          )}
        </div>
      </section>

      {/* Continue Watching */}
      {lib.user && continueWatching.length > 0 && (
        <section aria-labelledby="continue-watching-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="continue-watching-heading"
              className="flex items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)]"
            >
              <Clock className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Lanjutkan Tontonan
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {continueWatching.map((item) => {
              const resumeMin = Math.floor((item.positionSeconds ?? 0) / 60);
              return (
                <button
                  key={`${item.provider}:${item.animeId}`}
                  type="button"
                  onClick={() => {
                    void (async () => {
                      try {
                        const detail = await fetchAnimeDetail(item.provider as any, item.animeId);
                        const playable = getPlayableEntry(item.provider, item.animeId);
                        if (onWatch) {
                          onWatch(detail, playable);
                          return;
                        }
                      } catch {
                        // Fall back to detail page.
                      }
                      const anime: Anime = {
                        id: item.animeId,
                        provider: item.provider as any,
                        title: item.title,
                        synonyms: [],
                        coverImage: item.coverImage,
                        genres: [],
                        status: "unknown",
                      };
                      onSelectAnime(anime);
                    })();
                  }}
                  className="flex flex-col gap-1.5 overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-left transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--yh-bg-muted)]">
                    {item.coverImage ? (
                      <img
                        src={item.coverImage}
                        alt={`Poster ${item.title}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center gap-2 p-3 text-center text-[var(--yh-text-muted)]">
                        <Tv className="h-8 w-8" aria-hidden="true" />
                        <span className="text-xs">Poster tidak tersedia</span>
                      </div>
                    )}
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-semibold">
                      <Play className="h-3 w-3" aria-hidden="true" />
                      Lanjut
                    </span>
                    <span className="absolute right-2 bottom-2 bg-black/60 px-2 py-1 text-xs text-white rounded-[var(--yh-radius-control)]">
                      {resumeMin} menit
                    </span>
                  </div>
                  <span className="line-clamp-1 text-sm font-semibold text-[var(--yh-text-primary)]">
                    {item.title}
                  </span>
                  <span className="text-xs text-[var(--yh-text-secondary)]">
                    Ditonton {resumeMin} menit lalu
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[var(--yh-text-muted)]">
            Klik judul untuk melanjutkan dari terakhir ditonton.
          </p>
        </section>
      )}

      <PersonalRecommendations onSelectAnime={onSelectAnime} limit={10} />

      {catalog.status === "loading" && (
        <section aria-label="Memuat katalog" className="space-y-4">
          <div className="h-56 animate-pulse rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-muted)]/70 sm:h-72" />
          <AnimeSkeleton count={8} />
        </section>
      )}

      {catalog.status === "error" && (
        <SectionError message={catalog.error || "Gagal memuat metadata."} onRetry={retry} />
      )}

      {catalog.status === "ready" && visibleItems.length === 0 && (
        <div className="rounded-[var(--yh-radius-card)] border border-dashed border-[var(--yh-border-strong)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--yh-text-primary)]">
            Belum ada anime yang cocok dengan pencarian atau filter ini.
          </p>
          {streamingOnly && (
            <p className="mt-1 text-xs text-[var(--yh-text-secondary)]">
              Coba nonaktifkan &quot;Hanya streaming tersedia&quot; untuk melihat semua katalog.
            </p>
          )}
        </div>
      )}

      {catalog.status === "ready" && visibleItems.length > 0 && (
        <>
          {/* Hero */}
          {heroAnime && (
            <section
              aria-labelledby="anime-hero-heading"
              className="relative overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)]"
            >
              {heroAnime.bannerImage || heroAnime.coverImage ? (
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
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {LIST_LABELS[listKind]}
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

                </div>
              </div>
            </section>
          )}

          {/* List tabs */}
          <section aria-labelledby="anime-catalog-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="anime-catalog-heading"
                className="flex items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)]"
              >
                <TrendingUp className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
                Katalog Anime
              </h2>
              <div className="text-right">
                <span className="block text-xs text-[var(--yh-text-muted)]">
                  {visibleItems.length} judul
                </span>
                {catalog.sources && catalog.sources.length > 0 && (
                  <span className="block text-[10px] text-[var(--yh-text-muted)]">
                    Metadata: {catalog.sources.map((p) => METADATA_SOURCE_LABELS[p] ?? p).join(" · ")}
                  </span>
                )}
              </div>
            </div>

            <div role="tablist" aria-label="Kategori katalog" className="flex flex-wrap gap-2">
              {LIST_ORDER.map((key) => {
                const active = listKind === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setListKind(key);
                    }}
                    className={`rounded-[var(--yh-radius-pill)] border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] ${
                      active
                        ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                        : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                    }`}
                  >
                    {LIST_LABELS[key]}
                  </button>
                );
              })}
              {onOpenSeason && (
                <button
                  type="button"
                  onClick={onOpenSeason}
                  className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--yh-bg-muted)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  <Calendar className="h-3 w-3 mr-1" aria-hidden="true" />
                  Musim
                </button>
              )}
            </div>

            <p className="text-xs text-[var(--yh-text-secondary)]">
              Badge warna pada kartu menunjukkan status tayang:
              Coming Soon, On Going, atau Completed. Aktifkan
              &quot;Hanya streaming tersedia&quot; untuk menjelajah ribuan judul yang bisa ditonton.
            </p>

            {visibleItems.length === 0 ? (
              <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-8 text-center">
                <p className="text-sm text-[var(--yh-text-secondary)]">
                  Tidak ada judul di katalog yang cocok dengan pencarian atau filter ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
                {visibleItems.map((anime) => (
                  <AnimeCard
                    key={`${anime.provider}:${anime.id}`}
                    anime={anime}
                    onSelect={onSelectAnime}
                  />
                ))}
              </div>
            )}
            {catalog.hasNextPage && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={isLoadingMore}
                  className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-5 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--yh-bg-muted)] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isLoadingMore ? (
                    <span className="flex items-center gap-1">
                      <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Memuat…
                    </span>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Muat Lebih Banyak
                    </>
                  )}
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {/* Free legal streaming (Internet Archive) */}
      <section aria-labelledby="free-watch-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="free-watch-heading"
            className="flex items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)]"
          >
            <Globe className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Gratis Ditonton
          </h2>
          <span className="text-xs text-[var(--yh-text-muted)]">
            Film anime domain publik / Creative Commons
          </span>
        </div>
        {freeWatch.status === "loading" && <AnimeSkeleton count={4} />}
        {freeWatch.status === "error" && (
          <SectionError
            message={freeWatch.error || "Gagal dimuat."}
            onRetry={() => {
              setFreeWatch({ status: "loading", items: [] });
              setReloadToken((n) => n + 1);
            }}
          />
        )}
        {freeWatch.status === "ready" && freeWatch.items.length === 0 && (
          <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-6 text-center">
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Belum ada judul anime gratis yang ditemukan.
            </p>
          </div>
        )}
        {freeWatch.status === "ready" && freeWatch.items.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {freeWatch.items.map((item) => (
              <a
                key={item.identifier}
                href={item.detailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
              >
                <img
                  src={item.posterUrl}
                  alt={`Poster ${item.title}`}
                  loading="lazy"
                  className="aspect-[2/3] w-full object-cover transition-opacity group-hover:opacity-90"
                />
                <div className="space-y-1 p-2.5">
                  <span className="line-clamp-2 block text-sm font-medium text-[var(--yh-text-primary)]">
                    {item.title}
                  </span>
                  <span
                    className={`inline-block rounded-[var(--yh-radius-pill)] px-2 py-0.5 text-[10px] font-semibold ${
                      item.licenseStatus === "cc"
                        ? "bg-amber-500/15 text-amber-800 dark:text-amber-200"
                        : "bg-emerald-600/15 text-emerald-800 dark:text-emerald-300"
                    }`}
                  >
                    {item.licenseStatus === "cc"
                      ? "Creative Commons"
                      : item.licenseStatus === "public-domain-marker"
                        ? "Domain Publik"
                        : "Perlu Review Lisensi"}
                  </span>
                </div>
              </a>
            ))}
          </div>
        )}
        <p className="text-xs text-[var(--yh-text-muted)]">
          Judul dengan lisensi belum jelas ditandai &quot;Perlu Review Lisensi&quot; dan tidak
          dianggap pasti legal sampai diverifikasi.
        </p>
      </section>

      <ReleaseSchedule onSelectAnime={onSelectAnime} />

      <p className="flex items-start gap-2 text-xs text-[var(--yh-text-muted)]">
        <Star className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Status tayang ditandai dengan badge warna pada setiap kartu.
      </p>
    </div>
  );
}