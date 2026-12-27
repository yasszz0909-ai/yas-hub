"use client";

import { useCallback, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Play, Star } from "lucide-react";
import type { AnimeCatalogItem, AnimeEpisode, PlaybackResult } from "../types";
import {
  fetchCatalogDetail,
  fetchEpisodes,
  fetchPlayback,
  recordAnimeEvent,
} from "../api";
import { formatCatalogStatus } from "../format";
import { recordHistory, setProgress } from "../bookmarks";
import { useAsyncResource } from "../useAsyncResource";
import AnimeHubNav from "./AnimeHubNav";
import EpisodeNav from "./EpisodeNav";
import EpisodePicker from "./EpisodePicker";
import EpisodePlayer from "./EpisodePlayer";
import { ErrorBlock, LoadingBlock } from "./Feedback";

interface EpisodeViewProps {
  malId: number;
  episode: number;
  initialTitle?: string;
}

export default function EpisodeView({
  malId,
  episode,
  initialTitle,
}: EpisodeViewProps) {
  const loadPlayback = useCallback(
    () => fetchPlayback(malId, episode),
    [malId, episode]
  );
  const playbackResource = useAsyncResource(
    loadPlayback,
    "Gagal memuat sumber pemutar. Coba lagi."
  );

  const loadDetail = useCallback(() => fetchCatalogDetail(malId), [malId]);
  const detailResource = useAsyncResource(loadDetail, "Gagal memuat detail anime.");
  const loadEpisodes = useCallback(() => fetchEpisodes(malId), [malId]);
  const episodesResource = useAsyncResource(
    loadEpisodes,
    "Gagal memuat daftar episode."
  );

  const playback: PlaybackResult | null = playbackResource.data;
  const detail: AnimeCatalogItem | null = detailResource.data;
  const episodes: AnimeEpisode[] = episodesResource.data?.episodes ?? [];
  const title = detail?.titleRomaji || initialTitle || `Anime #${malId}`;
  const totalEpisodes =
    playback?.totalEpisodes ?? detail?.episodes ?? episodes.length;
  const posterUrl = detail?.posterUrl;

  useEffect(() => {
    if (!playback || playback.type === "unavailable") return;
    recordHistory({
      malId,
      title,
      posterUrl,
      episode,
      totalEpisodes: totalEpisodes > 0 ? totalEpisodes : undefined,
    });
    setProgress(malId, episode);
  }, [playback, malId, episode, title, posterUrl, totalEpisodes]);

  const episodeTitle = episodes.find((item) => item.number === episode)?.title;

  return (
    <div className="space-y-6">
      <AnimeHubNav />

      <header className="ah-playhead">
        <div className="min-w-0">
          <Link
            href={`/apps/anime-hub/${malId}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {title}
          </Link>
          <h2 className="ah-playhead-title">
            Episode {episode}
            {episodeTitle ? ` — ${episodeTitle}` : ""}
          </h2>
          <p className="ah-playhead-subtitle">
            {totalEpisodes > 0
              ? `Episode ${episode} dari ${totalEpisodes}`
              : "Pilih episode dan mulai menonton."}
          </p>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {playbackResource.loading && (
            <LoadingBlock label="Menyiapkan pemutar..." />
          )}

          {!playbackResource.loading && playbackResource.error && (
            <ErrorBlock
              message={playbackResource.error}
              onRetry={playbackResource.reload}
            />
          )}

          {!playbackResource.loading && !playbackResource.error && (
            <>
              <EpisodePlayer
                playback={playback}
                title={`${title} Episode ${episode}`}
                onStart={() => recordAnimeEvent("play", { malId, episode })}
              />
              <EpisodeNav
                malId={malId}
                episode={episode}
                totalEpisodes={totalEpisodes > 0 ? totalEpisodes : undefined}
              />
            </>
          )}
        </div>

        <aside className="space-y-4">
          {episodes.length > 0 && (
            <section className="ah-panel">
              <p className="ah-section-kicker">Pilih Episode</p>
              <h3 className="ah-panel-title mt-1">Episode Lainnya</h3>
              <div className="mt-3">
                <EpisodePicker
                  malId={malId}
                  episodes={episodes}
                  currentEpisode={episode}
                  compact
                />
              </div>
            </section>
          )}

          {detail && (
            <section className="ah-panel">
              <p className="ah-section-kicker">Tentang Judul</p>
              <h3 className="ah-panel-title mt-1">{title}</h3>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                {detail.score ? (
                  <span className="ah-chip">
                    <Star
                      className="h-3 w-3 fill-current text-amber-500"
                      aria-hidden="true"
                    />
                    {detail.score.toFixed(1)}
                  </span>
                ) : null}
                {detail.status ? (
                  <span className="ah-chip">
                    {formatCatalogStatus(detail.status)}
                  </span>
                ) : null}
              </div>

              {detail.synopsis && (
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[var(--yh-text-secondary)]">
                  {detail.synopsis}
                </p>
              )}

              <Link
                href={`/apps/anime-hub/${malId}`}
                className="ah-btn ah-btn-secondary mt-3 w-full"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Lihat Detail Anime
              </Link>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
