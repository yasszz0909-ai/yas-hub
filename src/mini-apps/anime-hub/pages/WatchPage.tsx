"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { ArrowLeft, Info, Play, SkipForward, Timer, Tv } from "lucide-react";
import AnimePlayer, { type AnimePlayerHandle } from "../components/AnimePlayer";
import EpisodeList from "../components/EpisodeList";
import { useLibrary } from "../hooks/useLibrary";
import { buildPlaylistVideos } from "../services/playlist-service";
import { getPlaylistVideoCount } from "../catalog/playable-catalog";
import type { Anime, AnimeDetail, PlayableAnime } from "../types";

interface WatchPageProps {
  anime: AnimeDetail;
  playable: PlayableAnime;
  onBackToDetail: () => void;
  onSelectAnime: (anime: Anime) => void;
}

export default function WatchPage({
  anime,
  playable,
  onBackToDetail,
  onSelectAnime,
}: WatchPageProps) {
  const playerHandleRef = useRef<AnimePlayerHandle | null>(null);
  const lastHistoryAtRef = useRef(0);
  const historyRecordedForRef = useRef("");
  const [playlistVideoIds, setPlaylistVideoIds] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const lib = useLibrary();

  const sourceKey = playable.playlistId
    ? `playlist:${playable.playlistId}`
    : `video:${playable.videoId ?? ""}`;

  // Playlist order is known from the YouTube player; episode numbers/titles are not guessed.
  const episodeLabel = playable.playlistId
    ? `Video ke-${activeIndex + 1} (playlist)`
    : "Video resmi";

  const recordHistory = useCallback(
    (positionSeconds?: number) => {
      if (!lib.user) return;
      const now = Date.now();
      if (positionSeconds === undefined && historyRecordedForRef.current === sourceKey) return;
      if (positionSeconds !== undefined && now - lastHistoryAtRef.current < 60000) return;
      lastHistoryAtRef.current = now;
      historyRecordedForRef.current = sourceKey;
      void lib.recordHistory(
        {
          animeId: anime.id,
          provider: anime.provider,
          title: anime.title,
          coverImage: anime.coverImage,
          episodeLabel,
          positionSeconds,
        },
        episodeLabel
      );
    },
    [anime, episodeLabel, lib, sourceKey]
  );

  const handlePlaylistChange = useCallback((videoIds: string[], index: number) => {
    setPlaylistVideoIds(videoIds);
    setActiveIndex(index);
    setPlayerLoaded(true);
  }, []);

  const handleProgress = useCallback(
    (positionSeconds: number) => {
      recordHistory(positionSeconds);
    },
    [recordHistory]
  );

  const handlePlayingChange = useCallback(
    (playing: boolean) => {
      if (playing) recordHistory();
    },
    [recordHistory]
  );

  const hasNext = Boolean(playable.playlistId) && playlistVideoIds.length > 1 && activeIndex < playlistVideoIds.length - 1;

  // Episode list is built from playlist data even when the iframe is blocked.
  // Player-captured IDs win; otherwise the audited/synced video count renders
  // "Video ke-N" items without guessing titles.
  const episodeVideos = useMemo(
    () =>
      buildPlaylistVideos({
        knownCount: getPlaylistVideoCount(playable.playlistId) ?? null,
        playerVideoIds: playlistVideoIds,
      }),
    [playable.playlistId, playlistVideoIds]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToDetail}
          className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Detail
        </button>
        {hasNext && (
          <button
            type="button"
            onClick={() => playerHandleRef.current?.nextVideo()}
            className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-sm font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
          >
            Episode Berikutnya
            <SkipForward className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <AnimePlayer
        ref={playerHandleRef}
        playlistId={playable.playlistId}
        videoId={playable.videoId}
        title={anime.title}
        startSeconds={lib.historyFor(anime.id, anime.provider)?.positionSeconds}
        onPlaylistChange={handlePlaylistChange}
        onProgress={handleProgress}
        onPlayingChange={handlePlayingChange}
      />

      <section aria-labelledby="watch-info-heading" className="space-y-2">
        <h2 id="watch-info-heading" className="text-lg font-bold text-[var(--yh-text-primary)]">
          {anime.title}
        </h2>
        <p className="flex flex-wrap items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
          <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--yh-accent-text)]">
            {episodeLabel}
          </span>
          <span>{playable.playlistId ? "Playlist resmi YouTube" : "Video resmi YouTube"}</span>
          <span aria-hidden="true">·</span>
          <span>{playable.channelName}</span>
          {playable.language && (
            <>
              <span aria-hidden="true">·</span>
              <span>Bahasa: {playable.language}</span>
            </>
          )}
        </p>
        {playable.region && playable.region.length > 0 && (
          <p className="flex items-start gap-2 text-xs text-[var(--yh-text-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Ketersediaan wilayah: {playable.region.join(", ")}. Di luar wilayah ini video dapat
            dibatasi oleh YouTube. Jika video tidak dapat diputar, pemutar menampilkan pesan error
            resmi YouTube dan tidak melewati pembatasan.
          </p>
        )}

        {lib.historyFor(anime.id, anime.provider)?.positionSeconds && (
          <p className="flex items-start gap-2 text-xs text-[var(--yh-text-muted)]">
            <Timer className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Lanjutkan dari{" "}
            <span className="font-medium text-[var(--yh-text-primary)]">
              {Math.floor(lib.historyFor(anime.id, anime.provider)!.positionSeconds / 60)} menit
            </span>
            .
          </p>
        )}
        <a
          href={playable.channelUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-xs font-medium text-[var(--yh-accent-text)] hover:underline"
        >
          Kunjungi kanal resmi {playable.channelName}
        </a>
      </section>

      {lib.notice && (
        <p role="status" className="text-xs text-[var(--yh-text-secondary)]">
          {lib.notice}
        </p>
      )}
      {lib.user && !lib.library.schemaReady && (
        <p className="text-xs text-[var(--yh-text-muted)]">
          Riwayat tontonan belum dapat disimpan karena tabel data pengguna AnimeHub belum
          tersedia di database.
        </p>
      )}

      {playable.playlistId && (
        <EpisodeList
          videos={episodeVideos}
          activeIndex={activeIndex}
          onSelect={(index) => playerHandleRef.current?.playVideoAt(index)}
        />
      )}

      {anime.related.length > 0 && (
        <section aria-labelledby="watch-related-heading" className="space-y-3">
          <h3 id="watch-related-heading" className="text-base font-semibold text-[var(--yh-text-primary)]">
            Rekomendasi Terkait
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {anime.related.map((rel) => (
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

      <p className="flex items-start gap-2 text-xs text-[var(--yh-text-muted)]">
        <Play className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Menonton melalui pemutar resmi YouTube. Semua iklan yang ditampilkan YouTube tetap berjalan.
      </p>
    </div>
  );
}
