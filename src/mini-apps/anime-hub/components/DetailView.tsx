"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, Play, Star } from "lucide-react";
import type { AnimeCatalogItem, AnimeEpisode } from "../types";
import { fetchCatalogDetail, fetchEpisodes, recordAnimeEvent } from "../api";
import { formatCatalogStatus } from "../format";
import { getProgress, isBookmarked, toggleBookmark } from "../bookmarks";
import { useAsyncResource } from "../useAsyncResource";
import AnimeHubNav from "./AnimeHubNav";
import EpisodePicker from "./EpisodePicker";
import FactsTable from "./FactsTable";
import ReviewSection from "./ReviewSection";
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

  useEffect(() => {
    recordAnimeEvent("detail_view", { malId });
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
    return (
      <div className="space-y-6">
        <AnimeHubNav />
        <LoadingBlock label="Memuat detail anime..." />
      </div>
    );
  }

  if (detailResource.error) {
    return (
      <div className="space-y-6">
        <AnimeHubNav />
        <ErrorBlock
          message={detailResource.error}
          onRetry={detailResource.reload}
        />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="space-y-6">
        <AnimeHubNav />
        <ErrorBlock
          message="Anime tidak ditemukan di katalog. Coba cari lewat halaman katalog."
          onRetry={detailResource.reload}
        />
      </div>
    );
  }

  // Badge dan tombol tonton hanya untuk judul dengan sumber terverifikasi.
  const canPlay = detail.watchable === true;
  const resumeEpisode = progress ?? 1;
  const backdropUrl = detail.posterUrlLarge || detail.posterUrl;

  return (
    <div className="space-y-6">
      <AnimeHubNav />

      <section className="ah-hero" aria-labelledby="anime-detail-title">
        {backdropUrl && (
          <img
            src={backdropUrl}
            alt=""
            aria-hidden="true"
            className="ah-hero-media ah-detail-backdrop"
          />
        )}
        <div className="ah-hero-wash" aria-hidden="true" />

        <div className="ah-hero-inner">
          <div className="ah-hero-poster">
            {detail.posterUrl ? (
              <img src={detail.posterUrl} alt={detail.titleRomaji} />
            ) : (
              <div className="flex h-full items-center justify-center p-2 text-center text-xs text-white/60">
                Tanpa poster
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="ah-kicker">Detail Anime</p>
            <h2 id="anime-detail-title" className="ah-hero-title">
              {detail.titleRomaji}
            </h2>

            {detail.titleEnglish && detail.titleEnglish !== detail.titleRomaji && (
              <p className="mt-1.5 text-sm text-white/65">{detail.titleEnglish}</p>
            )}
            {detail.titleIndonesian && (
              <p className="mt-0.5 text-sm text-white/65">
                {detail.titleIndonesian}
              </p>
            )}

            <div className="ah-hero-meta">
              {detail.score ? (
                <span className="inline-flex items-center gap-1">
                  <Star
                    className="h-3.5 w-3.5 fill-current text-amber-400"
                    aria-hidden="true"
                  />
                  {detail.score.toFixed(1)}
                </span>
              ) : null}
              {detail.status && <span>{formatCatalogStatus(detail.status)}</span>}
              {detail.episodes ? (
                <span>{detail.episodes} episode</span>
              ) : null}
              {detail.year && <span>{detail.year}</span>}
            </div>

            {detail.genres.length > 0 && (
              <div className="ah-hero-chips">
                {detail.genres.map((genre) => (
                  <span key={genre} className="ah-chip">
                    {genre}
                  </span>
                ))}
              </div>
            )}

            {canPlay && (
              <div className="mt-4">
                <span className="inline-flex items-center rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-200">
                  Bisa Ditonton
                </span>
              </div>
            )}

            <div className="ah-detail-actions">
              {canPlay ? (
                <Link
                  href={`/apps/anime-hub/${malId}/episode/${resumeEpisode}`}
                  className="ah-btn ah-btn-primary"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  {progress ? `Lanjut Episode ${progress}` : "Tonton Episode 1"}
                </Link>
              ) : (
                <p className="rounded-[var(--yh-radius-control)] border border-white/15 bg-black/20 px-3 py-2 text-xs text-white/65">
                  Sumber tontonan terverifikasi belum tersedia untuk judul ini.
                </p>
              )}

              <button
                type="button"
                onClick={handleBookmark}
                className={`ah-btn ${bookmarked ? "ah-btn-primary" : "ah-btn-inverse"}`}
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
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className="ah-panel">
          <p className="ah-section-kicker">Cerita</p>
          <h3 className="ah-panel-title mt-1">Sinopsis</h3>
          <p className="ah-synopsis mt-3 whitespace-pre-line">
            {detail.synopsis || "Tidak ada sinopsis tersedia."}
          </p>
        </section>

        <FactsTable item={detail} />
      </div>

      <section className="ah-panel">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="ah-section-kicker">Pemutaran</p>
            <h3 className="ah-panel-title mt-1">Daftar Episode</h3>
          </div>
          {episodes.length === 0 && !episodesResource.loading && (
            <span className="text-xs text-[var(--yh-text-muted)]">
              Episode akan tampil setelah pemutaran terverifikasi.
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

      <ReviewSection malId={malId} />
    </div>
  );
}
