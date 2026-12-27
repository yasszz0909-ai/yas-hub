"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, Play, Star } from "lucide-react";
import type { AnimeCatalogItem, AnimeEpisode } from "../types";
import { fetchCatalogDetail, fetchEpisodes } from "../api";
import { formatCatalogStatus } from "../format";
import { getProgress, isBookmarked, toggleBookmark } from "../bookmarks";
import { useAsyncResource } from "../useAsyncResource";
import EpisodePicker from "./EpisodePicker";
import FactsTable from "./FactsTable";
import { ErrorBlock, LoadingBlock } from "./Feedback";

interface DetailViewProps {
  malId: number;
}

export default function DetailView({ malId }: DetailViewProps) {
  const loadDetail = useCallback(() => fetchCatalogDetail(malId), [malId]);
  const detailResource = useAsyncResource(
    loadDetail,
    "Gagal memuat detail anime. Coba lagi."
  );
  const loadEpisodes = useCallback(() => fetchEpisodes(malId), [malId]);
  const episodesResource = useAsyncResource(
    loadEpisodes,
    "Gagal memuat daftar episode."
  );

  const [bookmarked, setBookmarked] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setBookmarked(isBookmarked(malId));
      const stored = getProgress(malId);
      setProgress(stored ? stored.episode : null);
    });
    return () => {
      active = false;
    };
  }, [malId]);

  const detail: AnimeCatalogItem | null = detailResource.data;
  const episodes: AnimeEpisode[] = episodesResource.data?.episodes ?? [];
  const episodeSource = episodesResource.data?.source ?? "";

  const handleBookmark = () => {
    if (!detail) return;
    const next = toggleBookmark({
      malId: detail.malId,
      title: detail.titleRomaji,
      posterUrl: detail.posterUrl,
      score: detail.score,
    });
    setBookmarked(next.some((item) => item.malId === detail.malId));
  };

  if (detailResource.loading) {
    return <LoadingBlock label="Memuat detail anime..." />;
  }

  if (detailResource.error) {
    return (
      <ErrorBlock message={detailResource.error} onRetry={detailResource.reload} />
    );
  }

  if (!detail) {
    return (
      <ErrorBlock
        message="Anime tidak ditemukan di katalog. Coba cari lewat halaman katalog."
        onRetry={detailResource.reload}
      />
    );
  }

  // Badge dan tombol tonton hanya untuk judul dengan sumber terverifikasi.
  const canPlay = detail.watchable === true;
  const resumeEpisode = progress ?? 1;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-4">
          <div className="aspect-[2/3] overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]">
            {detail.posterUrl ? (
              <img
                src={detail.posterUrl}
                alt={detail.titleRomaji}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[var(--yh-text-muted)]">
                Tanpa poster
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {canPlay ? (
              <>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-[var(--yh-radius-pill)] bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Bisa Ditonton
                </span>
                <Link
                  href={`/apps/anime-hub/${malId}/episode/${resumeEpisode}`}
                  className="inline-flex items-center justify-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  {progress ? `Lanjut Episode ${progress}` : "Tonton Episode 1"}
                </Link>
              </>
            ) : (
              <p className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-3 py-2 text-xs text-[var(--yh-text-muted)]">
                Sumber tontonan terverifikasi belum tersedia untuk judul ini.
              </p>
            )}
            <button
              type="button"
              onClick={handleBookmark}
              className="inline-flex items-center justify-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2.5 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              {bookmarked ? (
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
              {bookmarked ? "Tersimpan di Bookmark" : "Simpan ke Bookmark"}
            </button>
          </div>
        </div>

        <div className="space-y-5 md:col-span-8">
          <div>
            <h2 className="text-xl font-bold text-[var(--yh-text-primary)] sm:text-2xl">
              {detail.titleRomaji}
            </h2>
            {detail.titleEnglish && detail.titleEnglish !== detail.titleRomaji && (
              <p className="text-sm text-[var(--yh-text-secondary)]">
                {detail.titleEnglish}
              </p>
            )}
            {detail.titleIndonesian && (
              <p className="text-sm text-[var(--yh-text-secondary)]">
                {detail.titleIndonesian}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[var(--yh-text-secondary)]">
              {detail.score ? (
                <span className="inline-flex items-center gap-1">
                  <Star
                    className="h-4 w-4 fill-current text-amber-500"
                    aria-hidden="true"
                  />
                  {detail.score.toFixed(1)}
                </span>
              ) : null}
              {detail.status && <span>{formatCatalogStatus(detail.status)}</span>}
              {detail.episodes ? <span>{detail.episodes} episode</span> : null}
            </div>
          </div>

          <FactsTable item={detail} />

          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
            <h3 className="mb-2 text-base font-semibold text-[var(--yh-text-primary)]">
              Sinopsis
            </h3>
            <p className="whitespace-pre-line text-sm text-[var(--yh-text-secondary)]">
              {detail.synopsis || "Tidak ada sinopsis tersedia."}
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[var(--yh-text-primary)]">
            Daftar Episode
          </h3>
          {episodeSource === "cache" && (
            <span className="text-xs text-[var(--yh-text-muted)]">
              Judul episode belum tersedia.
            </span>
          )}
        </div>
        {episodesResource.loading ? (
          <LoadingBlock label="Memuat daftar episode..." />
        ) : episodesResource.error ? (
          <ErrorBlock
            message={episodesResource.error}
            onRetry={episodesResource.reload}
          />
        ) : (
          <EpisodePicker malId={malId} episodes={episodes} />
        )}
      </section>
    </div>
  );
}
