"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Film,
  Loader2,
  Play,
  Search,
  Sparkles,
  Tv2,
  X,
} from "lucide-react";

import type {
  CatalogAnimeCard,
  CatalogAnimeDetail,
  EpisodeKind,
  PublicationStatus,
  SourceStatus,
} from "@/lib/animehub/types";

type CatalogTab = "all" | "ongoing" | "completed" | "coming-soon";

interface CatalogResponse {
  items: CatalogAnimeCard[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

interface PlaybackResponse {
  anime: {
    id: string;
    slug: string;
    title: string;
    posterUrl: string | null;
  };
  episode: {
    id: string;
    number: number;
    kind: EpisodeKind;
    title: string | null;
  };
  streams: {
    id: string;
    quality: string;
    mediaType: "mp4" | "hls";
  }[];
}

const TABS: { value: CatalogTab; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Tamat" },
  { value: "coming-soon", label: "Segera Tayang" },
];

const PAGE_SIZE = 18;

function statusLabel(status: SourceStatus): string {
  if (status === "ONGOING") return "Ongoing";
  if (status === "COMPLETED") return "Tamat";
  return "Segera Tayang";
}

function publicationLabel(status: PublicationStatus): string {
  if (status === "PLAYABLE") return "Siap ditonton";
  if (status === "COMING_SOON") return "Segera tayang";
  return "Belum tersedia";
}

function episodeLabel(kind: EpisodeKind, number: number): string {
  return kind === "special" ? `Special ${number}` : `Episode ${number}`;
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function Poster({
  src,
  alt,
  sizes,
  priority = false,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--yh-accent-soft)] via-[var(--yh-bg-muted)] to-[var(--yh-bg-primary)]">
        <Film className="h-10 w-10 text-[var(--yh-text-muted)]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized
      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      onError={() => setFailed(true)}
    />
  );
}

function StatePanel({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
        <Sparkles className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-[var(--yh-text-primary)]">{title}</h2>
      <p className="max-w-md text-sm leading-relaxed text-[var(--yh-text-secondary)]">{message}</p>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-2 rounded-full bg-[var(--yh-accent)] px-4 py-2 text-sm font-semibold text-[var(--yh-accent-fg)] transition-colors hover:bg-[var(--yh-accent-hover)]"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

export default function AnimeHubApp() {
  const [tab, setTab] = useState<CatalogTab>("all");
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detail, setDetail] = useState<CatalogAnimeDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(null);
  const [playback, setPlayback] = useState<PlaybackResponse | null>(null);
  const [playbackLoading, setPlaybackLoading] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedQuery(query.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (selectedSlug) return;
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        if (tab !== "all") params.set("status", tab);
        if (appliedQuery) params.set("q", appliedQuery);
        const response = await fetch(`/api/animehub/catalog?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = (await response.json()) as CatalogResponse & { error?: string };
        if (!response.ok) throw new Error(data.error ?? "Katalog belum dapat dimuat.");
        setCatalog(data);
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(caught instanceof Error ? caught.message : "Katalog belum dapat dimuat.");
      } finally {
        setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [tab, appliedQuery, page, reloadKey, selectedSlug]);

  const loadDetail = useCallback(async (slug: string) => {
    setSelectedSlug(slug);
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    setSelectedEpisodeId(null);
    setPlayback(null);
    setPlaybackError(null);
    setVideoError(false);
    window.scrollTo({ top: 0, behavior: "smooth" });

    try {
      const response = await fetch(`/api/animehub/anime/${encodeURIComponent(slug)}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as CatalogAnimeDetail & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Detail anime belum dapat dimuat.");
      setDetail(data);
    } catch (caught) {
      setDetailError(caught instanceof Error ? caught.message : "Detail anime belum dapat dimuat.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetail = () => {
    setSelectedSlug(null);
    setDetail(null);
    setSelectedEpisodeId(null);
    setPlayback(null);
  };

  const selectEpisode = async (episodeId: string) => {
    setSelectedEpisodeId(episodeId);
    setPlayback(null);
    setPlaybackError(null);
    setVideoError(false);
    setPlaybackLoading(true);

    try {
      const response = await fetch(`/api/animehub/play/${encodeURIComponent(episodeId)}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as PlaybackResponse & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Episode belum dapat diputar.");
      if (data.streams.length === 0) throw new Error("Episode belum dapat diputar.");
      setPlayback(data);
    } catch (caught) {
      setPlaybackError(caught instanceof Error ? caught.message : "Episode belum dapat diputar.");
    } finally {
      setPlaybackLoading(false);
    }
  };

  if (selectedSlug) {
    const playable = detail?.publicationStatus === "PLAYABLE";
    const episodes = [...(detail?.episodes ?? [])].reverse();
    const stream = playback?.streams[0];

    return (
      <div className="mx-auto w-full max-w-6xl space-y-5">
        <button
          type="button"
          onClick={closeDetail}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke katalog
        </button>

        {detailLoading ? (
          <StatePanel title="Memuat anime" message="Sedang mengambil metadata dan daftar episode." />
        ) : null}

        {detailError ? (
          <StatePanel
            title="Gagal memuat anime"
            message={detailError}
            action={{ label: "Coba lagi", onClick: () => void loadDetail(selectedSlug) }}
          />
        ) : null}

        {detail ? (
          <>
            <div className="relative overflow-hidden rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] sm:p-7">
              <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--yh-accent-soft)] blur-3xl" />
              <div className="relative grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
                <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)]">
                  <Poster
                    src={detail.posterUrl}
                    alt={`Poster ${detail.title}`}
                    sizes="(max-width: 640px) 180px, 180px"
                    priority
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--yh-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--yh-accent-text)]">
                      {statusLabel(detail.sourceStatus)}
                    </span>
                    <span className="rounded-full bg-[var(--yh-bg-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--yh-text-secondary)]">
                      {publicationLabel(detail.publicationStatus)}
                    </span>
                  </div>
                  <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--yh-text-primary)] sm:text-4xl">
                    {detail.title}
                  </h1>
                  {detail.alternativeTitle ? (
                    <p className="mt-1 text-sm text-[var(--yh-text-muted)]">{detail.alternativeTitle}</p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[var(--yh-text-secondary)]">
                    {detail.type ? <span>{detail.type}</span> : null}
                    {detail.year ? (
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                        {detail.year}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1.5">
                      <Tv2 className="h-4 w-4" aria-hidden="true" />
                      {playable ? `${detail.episodes.length} episode` : "Belum tayang"}
                    </span>
                  </div>
                  {detail.genres.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {detail.genres.map((genre) => (
                        <span
                          key={genre}
                          className="rounded-full border border-[var(--yh-border-surface)] px-2.5 py-1 text-[11px] text-[var(--yh-text-secondary)]"
                        >
                          {genre}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--yh-text-secondary)]">
                    {detail.synopsis || "Sinopsis belum tersedia."}
                  </p>
                </div>
              </div>
            </div>

            {playable ? (
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
                <section className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--yh-accent-text)]">
                        Pemutar
                      </p>
                      <h2 className="mt-0.5 text-lg font-semibold text-[var(--yh-text-primary)]">
                        {playback
                          ? episodeLabel(playback.episode.kind, playback.episode.number)
                          : "Pilih episode"}
                      </h2>
                    </div>
                    {stream ? (
                      <span className="rounded-full bg-[var(--yh-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--yh-accent-text)]">
                        {stream.quality || "Default"}
                      </span>
                    ) : null}
                  </div>

                  <div className="relative aspect-video overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-black">
                    {!selectedEpisodeId ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-white/70">
                        <Play className="h-8 w-8 text-white/80" aria-hidden="true" />
                        Pilih salah satu episode untuk mulai menonton.
                      </div>
                    ) : playbackLoading ? (
                      <div className="flex h-full items-center justify-center text-white/80">
                        <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
                      </div>
                    ) : playbackError ? (
                      <div className="flex h-full items-center justify-center px-6 text-center text-sm text-red-200">
                        {playbackError}
                      </div>
                    ) : stream && !videoError ? (
                      <video
                        key={stream.id}
                        src={`/api/animehub/stream/${stream.id}`}
                        poster={detail.posterUrl ?? undefined}
                        controls
                        playsInline
                        preload="metadata"
                        className="h-full w-full bg-black"
                        onError={() => setVideoError(true)}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center px-6 text-center text-sm text-red-200">
                        Video belum dapat diputar. Coba episode lain atau muat ulang halaman.
                      </div>
                    )}
                  </div>
                  {playback?.episode.title ? (
                    <p className="mt-3 line-clamp-1 text-xs text-[var(--yh-text-muted)]">
                      {playback.episode.title}
                    </p>
                  ) : null}
                </section>

                <aside className="flex max-h-[560px] flex-col rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">Daftar episode</h2>
                    <span className="text-xs text-[var(--yh-text-muted)]">{episodes.length} episode</span>
                  </div>
                  <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                    {episodes.map((episode) => {
                      const active = episode.id === selectedEpisodeId;
                      return (
                        <button
                          key={episode.id}
                          type="button"
                          onClick={() => void selectEpisode(episode.id)}
                          aria-pressed={active}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                            active
                              ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                              : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
                          }`}
                        >
                          <span className="font-medium">
                            {episodeLabel(episode.kind, episode.number)}
                          </span>
                          {episode.airedAt ? (
                            <span className="shrink-0 text-[10px] text-[var(--yh-text-muted)]">
                              {formatDate(episode.airedAt)}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </aside>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 text-sm text-[var(--yh-text-secondary)]">
                <Clock3 className="h-5 w-5 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
                Judul ini sudah masuk katalog sebagai segera tayang. Pemutar akan tersedia setelah episode
                pertama lolos verifikasi.
              </div>
            )}
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[var(--yh-accent-soft)] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--yh-text-secondary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Anime Sub Indo
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-[var(--yh-text-primary)] sm:text-5xl">
            AnimeHub
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--yh-text-secondary)] sm:text-base">
            Tonton anime Sub Indo tanpa berpindah situs. Katalog ongoing, tamat, dan segera tayang;
            setiap episode baru tampil setelah lolos verifikasi metadata dan pemutaran.
          </p>
          <form
            onSubmit={(event) => event.preventDefault()}
            className="mt-5 flex max-w-xl items-center gap-2"
            role="search"
          >
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                type="search"
                placeholder="Cari judul anime..."
                aria-label="Cari judul anime"
                className="w-full rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] py-2.5 pl-10 pr-10 text-sm text-[var(--yh-text-primary)] outline-none placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setPage(1);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-1">
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setTab(item.value);
                setPage(1);
              }}
              aria-pressed={tab === item.value}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === item.value
                  ? "bg-[var(--yh-accent)] text-[var(--yh-accent-fg)]"
                  : "text-[var(--yh-text-secondary)] hover:bg-[var(--yh-bg-muted)] hover:text-[var(--yh-text-primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--yh-text-muted)]">
          {catalog ? `${catalog.total.toLocaleString("id-ID")} judul` : "Memuat katalog..."}
        </p>
      </div>

      {loading && !catalog ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: PAGE_SIZE }).map((_, index) => (
            <div
              key={index}
              className="aspect-[2/3] animate-pulse rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
            />
          ))}
        </div>
      ) : null}

      {error ? (
        <StatePanel
          title="Katalog belum dapat dimuat"
          message={error}
          action={{ label: "Coba lagi", onClick: () => setReloadKey((value) => value + 1) }}
        />
      ) : null}

      {!loading && !error && catalog && catalog.items.length === 0 ? (
        <StatePanel
          title={appliedQuery ? "Judul tidak ditemukan" : "Belum ada anime untuk ditampilkan"}
          message={
            appliedQuery
              ? "Coba gunakan kata kunci lain atau ganti filter kategori."
              : "Katalog masih disiapkan. Judul akan muncul setelah metadata dan seluruh episode yang dipublikasikan lolos verifikasi."
          }
        />
      ) : null}

      {catalog && catalog.items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {catalog.items.map((anime) => (
              <button
                key={anime.id}
                type="button"
                onClick={() => void loadDetail(anime.slug)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-left shadow-[var(--yh-shadow-card)] transition-all hover:-translate-y-1 hover:border-[var(--yh-accent)]"
              >
                <div className="relative aspect-[2/3] overflow-hidden bg-[var(--yh-bg-muted)]">
                  <Poster
                    src={anime.posterUrl}
                    alt={`Poster ${anime.title}`}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 to-transparent" />
                  <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                    {statusLabel(anime.sourceStatus)}
                  </span>
                  <span className="absolute bottom-2 left-2 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
                    {anime.publicationStatus === "COMING_SOON"
                      ? "Segera"
                      : `${anime.episodeCount} ep`}
                  </span>
                </div>
                <div className="p-2.5">
                  <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--yh-text-primary)]">
                    {anime.title}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--yh-text-muted)]">
                    <Tv2 className="h-3 w-3" aria-hidden="true" />
                    {anime.type ?? "Anime"}
                    {anime.year ? ` · ${anime.year}` : ""}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {catalog.total > catalog.pageSize ? (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] disabled:cursor-not-allowed disabled:opacity-40 hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Sebelumnya
              </button>
              <span className="text-xs text-[var(--yh-text-muted)]">
                Halaman {catalog.page} dari {Math.max(1, Math.ceil(catalog.total / catalog.pageSize))}
              </span>
              <button
                type="button"
                disabled={!catalog.hasNextPage}
                onClick={() => setPage((value) => value + 1)}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] disabled:cursor-not-allowed disabled:opacity-40 hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      <p className="text-center text-[11px] leading-relaxed text-[var(--yh-text-muted)]">
        Hanya judul yang lolos verifikasi yang ditampilkan di katalog dan pemutar publik.
      </p>
    </div>
  );
}
