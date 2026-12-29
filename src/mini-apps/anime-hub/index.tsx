"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  Film,
  Loader2,
  Play,
  Search,
  Sparkles,
  Tv2,
  X,
} from "lucide-react";

import {
  useAnimeDetail,
  useCatalogList,
  useCatalogSearch,
  type AnimeDetail as AnimeDetailData,
  type CatalogItem,
  type CatalogTab,
  type Episode,
  type EpisodeStream,
} from "@/lib/animehub/use-turso-catalog";

const TABS: { value: CatalogTab; label: string }[] = [
  { value: "PLAYABLE", label: "Siap Ditonton" },
  { value: "COMING_SOON", label: "Segera Tayang" },
];

const PAGE_SIZE = 18;

function sourceStatusLabel(status: CatalogItem["sourceStatus"]): string {
  if (status === "ONGOING") return "Ongoing";
  if (status === "COMPLETED") return "Tamat";
  return "Segera Tayang";
}

function publicationLabel(status: CatalogItem["publicationStatus"]): string {
  if (status === "PLAYABLE") return "Siap ditonton";
  if (status === "COMING_SOON") return "Segera tayang";
  return "Belum tersedia";
}

function needsMoreEpisodes(anime: CatalogItem): boolean {
  const total = anime.totalEpisodes ?? 0;
  return (
    total > 0 &&
    anime.verifiedEpisodeCount != null &&
    anime.verifiedEpisodeCount < total
  );
}

function coverageLabel(anime: CatalogItem): string {
  const total = anime.totalEpisodes ?? 0;
  const verified = anime.verifiedEpisodeCount;
  if (verified != null && total > 0) {
    return `${verified}/${total} ep`;
  }
  if (total > 0) return `${total} ep`;
  if (verified != null) {
    return `${verified} ep`;
  }
  return "Tayang";
}

function episodeLabel(episode: Episode): string {
  if (episode.isSpecial) {
    return episode.title || `Special ${episode.number ?? ""}`.trim();
  }
  return episode.number ? `Episode ${episode.number}` : episode.title || "Episode";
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

function CatalogCard({
  anime,
  onSelect,
}: {
  anime: CatalogItem;
  onSelect: () => void;
}) {
  const showProgress = needsMoreEpisodes(anime);

  return (
    <button
      type="button"
      onClick={onSelect}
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
          {sourceStatusLabel(anime.sourceStatus)}
        </span>
        <span className="absolute bottom-2 left-2 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
          {anime.publicationStatus === "COMING_SOON" ? "Segera" : coverageLabel(anime)}
        </span>
        {showProgress ? (
          <span className="absolute right-2 top-2 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-semibold text-amber-950 backdrop-blur">
            Sedang Dilengkapi
          </span>
        ) : null}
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
  );
}

function SearchResults({
  text,
  tab,
  onSelect,
}: {
  text: string;
  tab: CatalogTab;
  onSelect: (slug: string) => void;
}) {
  const { items, loading, error } = useCatalogSearch({
    text,
    tab,
    limit: 50,
  });

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[2/3] animate-pulse rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <StatePanel
        title="Pencarian gagal"
        message="Katalog sedang tidak dapat dijangkau. Coba lagi beberapa saat lagi."
      />
    );
  }

  if (items.length === 0) {
    return (
      <StatePanel
        title="Judul tidak ditemukan"
        message="Coba gunakan kata kunci lain atau pilih tab Siap Ditonton / Segera Tayang."
      />
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--yh-text-muted)]">
        {items.length} hasil untuk “{text.trim()}”
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((anime) => (
          <CatalogCard key={anime.id} anime={anime} onSelect={() => onSelect(anime.slug)} />
        ))}
      </div>
    </div>
  );
}

function CatalogPage({
  tab,
  searchText,
  onSelect,
}: {
  tab: CatalogTab;
  searchText: string;
  onSelect: (slug: string) => void;
}) {
  const { items, status, error, nextCursor, loadMore, retry } = useCatalogList({
    tab,
    pageSize: PAGE_SIZE,
  });

  if (status === "loading-first") {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: PAGE_SIZE }).map((_, index) => (
          <div
            key={index}
            className="aspect-[2/3] animate-pulse rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
          />
        ))}
      </div>
    );
  }

  if (status === "error" && items.length === 0) {
    return (
      <StatePanel
        title="Gagal memuat katalog"
        message={error ?? "Katalog sedang tidak dapat dijangkau."}
        action={{ label: "Coba lagi", onClick: retry }}
      />
    );
  }

  if (items.length === 0) {
    return (
      <StatePanel
        title={searchText ? "Judul tidak ditemukan" : "Belum ada anime untuk ditampilkan"}
        message={
          searchText
            ? "Coba gunakan kata kunci lain atau ganti filter kategori."
            : "Katalog sedang disiapkan. Judul akan muncul setelah metadata dan semua episode yang dipublikasikan lolos verifikasi."
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((anime) => (
          <CatalogCard key={anime.id} anime={anime} onSelect={() => onSelect(anime.slug)} />
        ))}
      </div>
      {error ? (
        <p className="text-center text-xs text-red-400">
          Pembaruan katalog tertunda. Data yang tampil mungkin belum terbaru.
        </p>
      ) : null}
      <div className="flex justify-center">
        {nextCursor ? (
          status === "loading-more" ? (
            <Loader2 className="h-5 w-5 animate-spin text-[var(--yh-text-muted)]" aria-label="Memuat" />
          ) : (
            <button
              type="button"
              onClick={() => void loadMore()}
              className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-xs font-semibold text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
            >
              Muat lebih banyak
            </button>
          )
        ) : (
          <p className="text-xs text-[var(--yh-text-muted)]">
            {items.length} judul ditampilkan
          </p>
        )}
      </div>
    </div>
  );
}

function Player({
  detail,
  selectedEpisodeId,
  onSelectEpisode,
}: {
  detail: AnimeDetailData;
  selectedEpisodeId: string | null;
  onSelectEpisode: (episode: Episode | null) => void;
}) {
  const [selectedStreamId, setSelectedStreamId] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);

  const episodes = useMemo(
    () => [...detail.episodes].sort((a, b) => (b.number ?? 0) - (a.number ?? 0)),
    [detail.episodes]
  );
  const selectedEpisode = episodes.find((episode) => episode.id === selectedEpisodeId) ?? null;
  const selectedStream =
    selectedEpisode?.streams.find((stream) => stream.id === selectedStreamId) ??
    selectedEpisode?.streams[0] ??
    null;

  useEffect(() => {
    setVideoError(false);
  }, [selectedStreamId, selectedEpisodeId]);

  const playEpisode = (episode: Episode) => {
    onSelectEpisode(episode);
    setSelectedStreamId(episode.streams[0]?.id ?? null);
    setVideoError(false);
  };

  const selectStream = (stream: EpisodeStream) => {
    setSelectedStreamId(stream.id);
    setVideoError(false);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--yh-accent-text)]">
              Pemutar
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-[var(--yh-text-primary)]">
              {selectedEpisode ? episodeLabel(selectedEpisode) : "Pilih episode"}
            </h2>
          </div>
          {selectedStream ? (
            <span className="rounded-full bg-[var(--yh-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--yh-accent-text)]">
              {selectedStream.quality || "Default"}
            </span>
          ) : null}
        </div>

        <div className="relative aspect-video overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-black">
          {!selectedEpisode ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-white/70">
              <Play className="h-8 w-8 text-white/80" aria-hidden="true" />
              Pilih salah satu episode untuk mulai menonton.
            </div>
          ) : !selectedStream ? (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-white/70">
              Stream episode ini belum tersedia.
            </div>
          ) : videoError ? (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-red-200">
              Video belum dapat diputar. Coba episode lain atau muat ulang halaman.
            </div>
          ) : selectedStream.playbackMode === "embed" && selectedStream.embedUrl ? (
            <iframe
              key={selectedStream.id}
              src={selectedStream.embedUrl}
              title={`${detail.anime.title} - ${selectedEpisode ? episodeLabel(selectedEpisode) : "Episode"}`}
              className="h-full w-full bg-black"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="origin"
              sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
            />
          ) : (
            <video
              key={selectedStream.id}
              src={`/api/animehub/stream/${selectedStream.id}`}
              poster={detail.anime.posterUrl ?? undefined}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full bg-black"
              onError={() => setVideoError(true)}
            />
          )}
        </div>

        {selectedEpisode && selectedEpisode.streams.length > 1 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--yh-text-muted)]">Kualitas</span>
            {selectedEpisode.streams.map((stream) => (
              <button
                key={stream.id}
                type="button"
                onClick={() => selectStream(stream)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  stream.id === selectedStream?.id
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                }`}
              >
                {stream.quality || "Default"}
              </button>
            ))}
          </div>
        ) : null}
        {selectedEpisode?.title ? (
          <p className="mt-3 line-clamp-1 text-xs text-[var(--yh-text-muted)]">
            {selectedEpisode.title}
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
            const active = episode.id === selectedEpisode?.id;
            return (
              <button
                key={episode.id}
                type="button"
                onClick={() => playEpisode(episode)}
                aria-pressed={active}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                  active
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
                }`}
              >
                <span className="font-medium">{episodeLabel(episode)}</span>
                <span className="shrink-0 text-[10px] text-[var(--yh-text-muted)]">
                  {episode.streams.length} stream
                </span>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}

function AnimeDetail({
  slug,
  onBack,
}: {
  slug: string;
  onBack: () => void;
}) {
  const { detail, loading, error, notFound } = useAnimeDetail(slug);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedEpisodeId(null);
  }, [slug]);

  if (loading && !detail) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--yh-text-muted)]" aria-label="Memuat" />
      </div>
    );
  }

  if (notFound || (!detail && !error)) {
    return (
      <StatePanel
        title="Anime tidak ditemukan"
        message="Judul ini sudah tidak tersedia di katalog publik."
        action={{ label: "Kembali ke katalog", onClick: onBack }}
      />
    );
  }

  if (!detail) {
    return (
      <StatePanel
        title="Gagal memuat detail"
        message={error ?? "Detail anime belum dapat dimuat."}
        action={{ label: "Kembali ke katalog", onClick: onBack }}
      />
    );
  }

  const playable = detail.anime.publicationStatus === "PLAYABLE";
  const episodeCount = detail.episodes.length;

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali ke katalog
      </button>

      <div className="relative overflow-hidden rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] sm:p-7">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--yh-accent-soft)] blur-3xl" />
        <div className="relative grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
          <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)]">
            <Poster
              src={detail.anime.posterUrl}
              alt={`Poster ${detail.anime.title}`}
              sizes="(max-width: 640px) 180px, 180px"
              priority
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--yh-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--yh-accent-text)]">
                {sourceStatusLabel(detail.anime.sourceStatus)}
              </span>
              <span className="rounded-full bg-[var(--yh-bg-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--yh-text-secondary)]">
                {publicationLabel(detail.anime.publicationStatus)}
              </span>
              {needsMoreEpisodes(detail.anime) ? (
                <span className="rounded-full bg-amber-400/90 px-2.5 py-1 text-[11px] font-semibold text-amber-950">
                  Sedang Dilengkapi
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--yh-text-primary)] sm:text-4xl">
              {detail.anime.title}
            </h1>
            {detail.anime.titleAlt ? (
              <p className="mt-1 text-sm text-[var(--yh-text-muted)]">{detail.anime.titleAlt}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[var(--yh-text-secondary)]">
              {detail.anime.type ? <span>{detail.anime.type}</span> : null}
              {detail.anime.year ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  {detail.anime.year}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <Tv2 className="h-4 w-4" aria-hidden="true" />
                {playable
                  ? detail.anime.totalEpisodes && detail.anime.totalEpisodes > 0
                    ? `${detail.anime.verifiedEpisodeCount ?? episodeCount}/${detail.anime.totalEpisodes} episode siap`
                    : `${episodeCount} episode siap`
                  : "Belum tayang"}
              </span>
            </div>
            {detail.anime.genres.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {detail.anime.genres.map((genre) => (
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
              {detail.anime.synopsis || "Sinopsis belum tersedia."}
            </p>
          </div>
        </div>
      </div>

      {playable ? (
        <Player
          detail={detail}
          selectedEpisodeId={selectedEpisodeId}
          onSelectEpisode={(episode) => setSelectedEpisodeId(episode?.id ?? null)}
        />
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 text-sm text-[var(--yh-text-secondary)]">
          <Clock3 className="h-5 w-5 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
          Judul ini sudah masuk katalog sebagai segera tayang. Pemutar akan tersedia setelah episode
          pertama lolos verifikasi.
        </div>
      )}
    </div>
  );
}

function AnimeHubContent() {
  const [tab, setTab] = useState<CatalogTab>("PLAYABLE");
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedQuery(query.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  const openAnime = (slug: string) => {
    setSelectedSlug(slug);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (selectedSlug) {
    return (
      <AnimeDetail
        slug={selectedSlug}
        onBack={() => {
          setSelectedSlug(null);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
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
                onChange={(event) => setQuery(event.target.value)}
                type="search"
                placeholder="Cari judul anime..."
                aria-label="Cari judul anime"
                className="w-full rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] py-2.5 pl-10 pr-10 text-sm text-[var(--yh-text-primary)] outline-none placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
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
              onClick={() => setTab(item.value)}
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
        <p className="text-xs text-[var(--yh-text-muted)]">Diperbarui otomatis dari collector</p>
      </div>

      {appliedQuery ? (
        <SearchResults text={appliedQuery} tab={tab} onSelect={openAnime} />
      ) : (
        <CatalogPage tab={tab} searchText={appliedQuery} onSelect={openAnime} />
      )}
    </div>
  );
}

export default function AnimeHubApp() {
  return <AnimeHubContent />;
}
