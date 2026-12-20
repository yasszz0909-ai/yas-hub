"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Globe, Play, Sparkles, Star, TrendingUp } from "lucide-react";
import AnimeCard from "../components/AnimeCard";
import AnimeFilters from "../components/AnimeFilters";
import AnimeSearch from "../components/AnimeSearch";
import AnimeSkeleton from "../components/AnimeSkeleton";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { fetchCatalogAnime } from "../services/metadata-service";
import { getVerifiedPlayableEntry } from "../catalog/playable-catalog";
import { searchArchiveAnime, type ArchiveAnime } from "../providers/streaming/internet-archive";
import type { Anime, AnimeListFilters } from "../types";

interface ExplorePageProps {
  onSelectAnime: (anime: Anime) => void;
}

type CatalogState = {
  status: "loading" | "ready" | "error";
  items: Anime[];
  error?: string;
};

type FreeWatchState = {
  status: "loading" | "ready" | "error";
  items: ArchiveAnime[];
  error?: string;
};

type CatalogCategory = "all" | "trending" | "popular" | "ongoing" | "completed" | "recent";

const CATEGORY_LABELS: Record<CatalogCategory, string> = {
  all: "Semua Tersedia",
  trending: "Trending",
  popular: "Populer",
  ongoing: "Sedang Tayang",
  completed: "Selesai",
  recent: "Baru Ditambahkan",
};

const CATEGORY_ORDER: CatalogCategory[] = [
  "all",
  "trending",
  "popular",
  "ongoing",
  "completed",
  "recent",
];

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

function matchesQuery(anime: Anime, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [anime.title, anime.titleEnglish, anime.titleNative, ...anime.synonyms]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export default function ExplorePage({ onSelectAnime }: ExplorePageProps) {
  const [queryInput, setQueryInput] = useState("");
  const debouncedQuery = useDebouncedValue(queryInput, 450);
  const [filters, setFilters] = useState<AnimeListFilters>({ genre: "", status: "", year: "" });
  const [category, setCategory] = useState<CatalogCategory>("all");
  const [catalog, setCatalog] = useState<CatalogState>({ status: "loading", items: [] });
  const [freeWatch, setFreeWatch] = useState<FreeWatchState>({ status: "loading", items: [] });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;
    fetchCatalogAnime("TRENDING_DESC")
      .then((res) => {
        if (!active) return;
        // Keep only titles that still have a verified official streaming entry.
        const verified = res.items.filter((item) =>
          Boolean(getVerifiedPlayableEntry(item.provider, item.id))
        );
        setCatalog({ status: "ready", items: verified });
      })
      .catch((error) => {
        if (!active) return;
        setCatalog({
          status: "error",
          items: [],
          error:
            error instanceof Error
              ? `Gagal memuat metadata dari AniList GraphQL API: ${error.message}`
              : "Gagal memuat metadata dari AniList GraphQL API.",
        });
      });
    return () => {
      active = false;
    };
  }, [reloadToken]);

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

  const hasActiveFilters = Boolean(
    debouncedQuery.trim() || filters.genre || filters.status || filters.year
  );

  const visibleItems = useMemo(() => {
    const items = catalog.items.filter((anime) => {
      if (!matchesQuery(anime, debouncedQuery)) return false;
      if (filters.genre && !anime.genres.includes(filters.genre)) return false;
      if (filters.status && anime.status !== filters.status) return false;
      if (typeof filters.year === "number" && anime.year !== filters.year) return false;
      return true;
    });

    switch (category) {
      case "trending":
        // Order comes directly from AniList sort: TRENDING_DESC.
        return items;
      case "popular":
        return [...items].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
      case "ongoing":
        return items.filter((anime) => anime.status === "ongoing");
      case "completed":
        return items.filter((anime) => anime.status === "completed");
      case "recent":
        return [...items].sort((a, b) => {
          const aEntry = getVerifiedPlayableEntry(a.provider, a.id);
          const bEntry = getVerifiedPlayableEntry(b.provider, b.id);
          return (bEntry?.verifiedAt ?? "").localeCompare(aEntry?.verifiedAt ?? "");
        });
      default:
        return items;
    }
  }, [catalog.items, category, filters.genre, filters.status, filters.year, debouncedQuery]);

  const heroAnime = catalog.items[0];
  const heroEntry = heroAnime ? getVerifiedPlayableEntry(heroAnime.provider, heroAnime.id) : undefined;

  return (
    <div className="space-y-8">
      {/* Search + filters */}
      <section aria-label="Pencarian dan filter katalog anime" className="space-y-3">
        <AnimeSearch value={queryInput} onChange={setQueryInput} />
        <AnimeFilters
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters({ genre: "", status: "", year: "" })}
        />
        {queryInput.trim() && queryInput !== debouncedQuery && (
          <p className="text-xs text-[var(--yh-text-muted)]" role="status">
            Mencari setelah Anda berhenti mengetik...
          </p>
        )}
      </section>

      {catalog.status === "loading" && (
        <section aria-label="Memuat katalog" className="space-y-4">
          <div className="h-56 animate-pulse rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-muted)]/70 sm:h-72" />
          <AnimeSkeleton count={8} />
        </section>
      )}

      {catalog.status === "error" && (
        <SectionError
          message={catalog.error || "Gagal memuat metadata dari AniList GraphQL API."}
          onRetry={() => {
            setCatalog({ status: "loading", items: [] });
            setReloadToken((n) => n + 1);
          }}
        />
      )}

      {catalog.status === "ready" && catalog.items.length === 0 && (
        <div className="rounded-[var(--yh-radius-card)] border border-dashed border-[var(--yh-border-strong)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--yh-text-primary)]">
            Belum ada anime dengan sumber streaming resmi yang terverifikasi.
          </p>
          <p className="mt-1 text-xs text-[var(--yh-text-secondary)]">
            AnimeHub tidak mengisi katalog dengan data atau sumber video buatan.
          </p>
        </div>
      )}

      {catalog.status === "ready" && catalog.items.length > 0 && (
        <>
          {/* Hero: highest AniList trending rank in the verified catalog */}
          {heroAnime && heroEntry && (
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
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Trending di AniList · Streaming Resmi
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
                  <span className="inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] bg-emerald-600 px-3 py-1 text-xs font-semibold">
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Streaming Tersedia · {heroEntry.channelName}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Category tabs */}
          <section aria-labelledby="anime-catalog-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="anime-catalog-heading"
                className="flex items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)]"
              >
                <TrendingUp className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
                Katalog Anime
              </h2>
              <span className="text-xs text-[var(--yh-text-muted)]">
                {catalog.items.length} judul dengan sumber resmi terverifikasi
              </span>
            </div>

            <div role="tablist" aria-label="Kategori katalog" className="flex flex-wrap gap-2">
              {CATEGORY_ORDER.map((key) => {
                const active = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(key)}
                    className={`rounded-[var(--yh-radius-pill)] border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] ${
                      active
                        ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                        : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                    }`}
                  >
                    {CATEGORY_LABELS[key]}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-[var(--yh-text-secondary)]">
              {category === "trending" &&
                "Urutan Trending berasal dari AniList (TRENDING_DESC), dibatasi pada judul yang tersedia untuk streaming."}
              {category === "popular" &&
                "Urutan Populer berasal dari jumlah popularitas AniList, dibatasi pada judul yang tersedia untuk streaming."}
              {category === "recent" &&
                "Urutan berdasarkan tanggal verifikasi sumber resmi di katalog AnimeHub."}
              {(category === "all" || category === "ongoing" || category === "completed") &&
                "Hanya anime dengan playlist YouTube resmi terverifikasi yang ditampilkan."}
              {hasActiveFilters && " Pencarian dan filter diterapkan pada katalog ini."}
            </p>

            {visibleItems.length === 0 ? (
              <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-8 text-center">
                <p className="text-sm text-[var(--yh-text-secondary)]">
                  Tidak ada judul di katalog yang cocok dengan pencarian atau filter ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {visibleItems.map((anime) => (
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

      {/* Free legal streaming (Internet Archive, public domain / CC) */}
      <section aria-labelledby="free-watch-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="free-watch-heading"
            className="flex items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)]"
          >
            <Globe className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Gratis Ditonton · Internet Archive
          </h2>
          <span className="text-xs text-[var(--yh-text-muted)]">
            Film anime domain publik / Creative Commons
          </span>
        </div>
        {freeWatch.status === "loading" && <AnimeSkeleton count={4} />}
        {freeWatch.status === "error" && (
          <SectionError
            message={`Internet Archive: ${freeWatch.error || "gagal dimuat."}`}
            onRetry={() => {
              setFreeWatch({ status: "loading", items: [] });
              setReloadToken((n) => n + 1);
            }}
          />
        )}
        {freeWatch.status === "ready" && freeWatch.items.length === 0 && (
          <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-6 text-center">
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Belum ada judul anime gratis yang ditemukan di Internet Archive.
            </p>
          </div>
        )}
        {freeWatch.status === "ready" && freeWatch.items.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {freeWatch.items.map((item) => (
              <a
                key={item.identifier}
                href={item.detailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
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
                      item.licenseStatus === "unknown"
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
          Diputar lewat pemutar resmi archive.org. Judul dengan lisensi belum jelas ditandai
          "Perlu Review Lisensi" dan tidak dianggap pasti legal sampai diverifikasi.
        </p>
      </section>

      <p className="flex items-start gap-2 text-xs text-[var(--yh-text-muted)]">
        <Star className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Metadata berasal dari AniList GraphQL API. Streaming hanya dari playlist resmi Muse Indonesia
        yang sudah diverifikasi. Sumber resmi saat ini tersedia untuk wilayah Indonesia; di luar
        wilayah itu YouTube dapat membatasi video.
      </p>
    </div>
  );
}
