"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Clock,
  Play,
  Star,
  Tv,
} from "lucide-react";
import { getPlayableEntry, getStreamingStatusForAnime } from "../catalog/playable-catalog";
import { AnimeDetailSkeleton } from "../components/AnimeSkeleton";
import PersonalRecommendations from "../components/PersonalRecommendations";
import { useLibrary } from "../hooks/useLibrary";
import { fetchAnimeDetail } from "../services/metadata-service";
import type { Anime, AnimeDetail, PlayableAnime } from "../types";

interface AnimeDetailPageProps {
  anime: Anime;
  onBack: () => void;
  onWatch: (anime: AnimeDetail, playable?: PlayableAnime) => void;
  onSelectAnime: (anime: Anime) => void;
}

export default function AnimeDetailPage({
  anime,
  onBack,
  onWatch,
  onSelectAnime,
}: AnimeDetailPageProps) {
  const [detail, setDetail] = useState<AnimeDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const lib = useLibrary();

  useEffect(() => {
    let active = true;
    fetchAnimeDetail(anime.provider, anime.id)
      .then((result) => {
        if (!active) return;
        setDetail(result);
        setStatus("ready");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat detail anime.");
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [anime.id, anime.provider]);

  const current = detail ?? anime;
  const playable = getPlayableEntry(current.provider, current.id);
  const canWatch = current.status !== "upcoming";
  const streamingStatus = getStreamingStatusForAnime(current);
  const streamStatusLabel =
    streamingStatus === "available"
      ? "Terverifikasi"
      : streamingStatus === "matched"
        ? "Cocok (Belum Diverifikasi)"
        : streamingStatus === "pending"
          ? "Menunggu Verifikasi"
          : null;

  const inWatchlist = lib.isSaved("watchlist", current.id, current.provider);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali ke Jelajah
      </button>

      {current.bannerImage && (
        <div className="relative h-40 w-full overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] sm:h-52">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.bannerImage}
            alt={`Gambar sampul ${current.title}`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <div className="mx-auto w-full max-w-[220px]">
          {current.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.coverImage}
              alt={`Poster ${current.title}`}
              loading="lazy"
              className="aspect-[2/3] w-full rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] object-cover"
            />
          ) : (
            <div className="flex aspect-[2/3] w-full items-center justify-center rounded-[var(--yh-radius-card)] border border-dashed border-[var(--yh-border-strong)] text-[var(--yh-text-muted)]">
              <Tv className="h-10 w-10" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--yh-text-primary)] sm:text-2xl">
              {current.title}
            </h2>
            {current.titleEnglish && current.titleEnglish !== current.title && (
              <p className="text-sm text-[var(--yh-text-secondary)]">{current.titleEnglish}</p>
            )}
            {current.titleNative && (
              <p className="text-xs text-[var(--yh-text-muted)]">{current.titleNative}</p>
            )}
            {current.synonyms.length > 0 && (
              <p className="mt-1 text-xs text-[var(--yh-text-muted)]">
                Judul lain: {current.synonyms.slice(0, 4).join(", ")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-2.5 py-1 font-medium text-[var(--yh-accent-text)]">
              {current.status === "ongoing"
                ? "On Going"
                : current.status === "completed"
                  ? "Completed"
                  : current.status === "upcoming"
                    ? "Coming Soon"
                    : "Status tidak diketahui"}
            </span>
            {current.year && (
              <span className="inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2.5 py-1 text-[var(--yh-text-secondary)]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {current.year}
              </span>
            )}
            <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2.5 py-1 text-[var(--yh-text-secondary)]">
              {current.episodes ? `${current.episodes} episode` : "Jumlah episode belum diketahui"}
            </span>
            {current.score ? (
              <span className="inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] bg-amber-500/15 px-2.5 py-1 font-medium text-amber-800 dark:text-amber-200">
                <Star className="h-3 w-3" aria-hidden="true" />
                {Math.round(current.score)}/100
              </span>
            ) : null}
            {streamStatusLabel && (
              <span
                className={`rounded-[var(--yh-radius-pill)] px-2.5 py-1 font-medium text-white ${
                  streamingStatus === "available" ? "bg-emerald-600" : "bg-amber-600"
                }`}
              >
                {streamStatusLabel}
              </span>
            )}
          </div>

          {current.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {current.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-xs text-[var(--yh-text-secondary)]"
                >
                  {genre}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void lib.toggle("watchlist", {
                  id: current.id,
                  provider: current.provider,
                  title: current.title,
                  coverImage: current.coverImage,
                })
              }
              disabled={lib.busy}
              aria-pressed={inWatchlist}
              className={`inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] disabled:opacity-60 ${
                inWatchlist
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)]"
              }`}
            >
              <Bookmark className="h-4 w-4" fill={inWatchlist ? "currentColor" : "none"} aria-hidden="true" />
              {inWatchlist ? "Di Watchlist" : "Tambahkan ke Watchlist"}
            </button>
          </div>

          {lib.notice && (
            <p role="status" className="text-xs text-[var(--yh-text-secondary)]">
              {lib.notice}
            </p>
          )}
          {!lib.user && !lib.authLoading && (
            <p className="text-xs text-[var(--yh-text-muted)]">
              Masuk dengan Google untuk menyimpan Watchlist dan riwayat tontonan ke akun Yas-Hub.
            </p>
          )}
        </div>
      </div>

      {/* Synopsis */}
      <section aria-labelledby="anime-synopsis-heading" className="space-y-2">
        <h3 id="anime-synopsis-heading" className="text-base font-semibold text-[var(--yh-text-primary)]">
          Sinopsis
        </h3>
        <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--yh-text-secondary)]">
          {current.synopsis || "Sinopsis belum tersedia untuk judul ini."}
        </p>
      </section>

      {/* Tonton */}
      <section
        aria-label="Tonton anime"
        className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
      >
        {!canWatch ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Anime ini belum dirilis, jadi belum ada episode yang bisa ditonton.
          </p>
        ) : streamingStatus === "unavailable" ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Belum tersedia untuk streaming.
          </p>
        ) : (
          <>
            <button
              type="button"
              onClick={() => detail && onWatch(detail, playable)}
              disabled={!detail}
              className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:opacity-60"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {streamingStatus === "available" ? "Tonton Sekarang" : "Coba Tonton"}
            </button>
            {streamingStatus !== "available" && (
              <p className="mt-2 text-xs text-[var(--yh-text-muted)]">
                Stream belum diverifikasi. Pemutar akan mencoba mencari episode yang tersedia.
              </p>
            )}
          </>
        )}
      </section>

      {/* Detail loading / error */}
      {status === "loading" && <AnimeDetailSkeleton />}
      {status === "error" && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          {error} Menampilkan data dasar dari kartu katalog.
        </div>
      )}

      <PersonalRecommendations
        onSelectAnime={onSelectAnime}
        seedGenres={current.genres}
        seedAnimeId={current.id}
        excludeIds={detail?.related.map((rel) => rel.id)}
        limit={8}
      />

      {/* Related titles */}
      {detail && detail.related.length > 0 && (
        <section aria-labelledby="anime-related-heading" className="space-y-3">
          <h3 id="anime-related-heading" className="text-base font-semibold text-[var(--yh-text-primary)]">
            Rekomendasi Terkait
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {detail.related.map((rel) => (
              <button
                key={`${rel.provider}:${rel.id}`}
                type="button"
                onClick={() =>
                  onSelectAnime({
                    id: rel.id,
                    provider: rel.provider,
                    title: rel.title,
                    synonyms: [],
                    coverImage: rel.coverImage,
                    genres: [],
                    status: "unknown",
                  })
                }
                className="overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-left transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
              >
                {rel.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={rel.coverImage}
                    alt={`Poster ${rel.title}`}
                    loading="lazy"
                    className="aspect-[2/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[2/3] w-full items-center justify-center bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]">
                    <Tv className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
                <span className="line-clamp-2 block p-2.5 text-sm font-medium text-[var(--yh-text-primary)]">
                  {rel.title}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
