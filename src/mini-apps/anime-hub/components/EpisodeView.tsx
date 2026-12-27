"use client";

import { useCallback, useEffect } from "react";
import Link from "next/link";
import type { AnimeCatalogItem, AnimeEpisode, PlaybackResult } from "../types";
import { fetchCatalogDetail, fetchEpisodes, fetchPlayback } from "../api";
import { recordHistory, setProgress } from "../bookmarks";
import { useAsyncResource } from "../useAsyncResource";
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
      <div className="space-y-1">
        <Link
          href={`/apps/anime-hub/${malId}`}
          className="inline-block rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          {title}
        </Link>
        <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">
          Episode {episode}
          {episodeTitle ? ` — ${episodeTitle}` : ""}
        </h2>
      </div>

      {playbackResource.loading && <LoadingBlock label="Menyiapkan pemutar..." />}

      {!playbackResource.loading && playbackResource.error && (
        <ErrorBlock
          message={playbackResource.error}
          onRetry={playbackResource.reload}
        />
      )}

      {!playbackResource.loading && !playbackResource.error && (
        <>
          <EpisodePlayer playback={playback} title={`${title} Episode ${episode}`} />
          <EpisodeNav
            malId={malId}
            episode={episode}
            totalEpisodes={totalEpisodes > 0 ? totalEpisodes : undefined}
          />
        </>
      )}

      {episodes.length > 0 && (
        <section className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
          <h3 className="mb-3 text-base font-semibold text-[var(--yh-text-primary)]">
            Episode Lainnya
          </h3>
          <EpisodePicker
            malId={malId}
            episodes={episodes}
            currentEpisode={episode}
          />
        </section>
      )}
    </div>
  );
}
