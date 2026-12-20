"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import * as LucideIcons from "lucide-react";

const ArrowLeft = LucideIcons.ArrowLeft;
const Info = LucideIcons.Info;
const Play = LucideIcons.Play;
const SkipForward = LucideIcons.SkipForward;
const Tv = LucideIcons.Tv;

import AnimePlayer, { type AnimePlayerHandle } from "../components/AnimePlayer";
import EpisodeList from "../components/EpisodeList";
import { useLibrary } from "../hooks/useLibrary";
import { buildPlaylistVideos } from "../services/playlist-service";
import { getPlaylistVideoCount } from "../catalog/playable-catalog";
import type { Anime, AnimeDetail, PlayableAnime, StreamSource } from "../types";

interface WatchPageProps {
  anime: AnimeDetail;
  playable?: PlayableAnime;
  onBackToDetail: () => void;
  onSelectAnime: (anime: Anime) => void;
}

const sourceLabel = (provider: string): string => {
  switch (provider) {
    case "youtube": return "YouTube Resmi";
    case "dailymotion": return "Dailymotion";
    case "archive": return "Internet Archive";
    case "hls": return "HLS Stream";
    case "proxy": return "Proxy Server";
    default: return "Sumber Streaming";
  }
};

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
  const [episode, setEpisode] = useState(1);
  const [streamEpisodes, setStreamEpisodes] = useState<number[]>([]);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const lib = useLibrary();

  const sources = playable?.sources;
  const activeSource = sources?.[playable?.defaultSourceIndex ?? 0] as StreamSource | undefined;
  const label = sourceLabel(activeSource?.provider ?? "unknown");
  const youtubeSource = activeSource?.provider === "youtube";

  const titles = useMemo(() => {
    const list = [anime.title, anime.titleEnglish, ...anime.synonyms];
    return Array.from(new Set(list.filter((t): t is string => Boolean(t && t.trim()))));
  }, [anime.title, anime.titleEnglish, anime.synonyms]);

  const episodeLabel = youtubeSource ? `Episode ${activeIndex + 1}` : `Episode ${episode}`;

  const sourceKey = activeSource?.provider === "youtube"
    ? `playlist:${(activeSource as any).playlistId ?? (activeSource as any).videoId ?? ""}`
    : `${activeSource?.provider ?? "stream"}:${(activeSource as any)?.sourceUrl ?? (activeSource as any)?.videoId ?? (activeSource as any)?.identifier ?? (activeSource as any)?.manifestUrl ?? ""}:${episode}`;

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

  const handleEpisodesChange = useCallback((episodes: number[]) => {
    setStreamEpisodes(episodes);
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

  const hasNext = youtubeSource && Boolean(playlistVideoIds.length > 1 && activeIndex < playlistVideoIds.length - 1);

  const activePlaylistId =
    youtubeSource && activeSource && "playlistId" in activeSource
      ? (activeSource as any).playlistId
      : undefined;

  const episodeVideos = useMemo(
    () =>
      buildPlaylistVideos({
        knownCount: getPlaylistVideoCount(activePlaylistId) ?? null,
        playerVideoIds: playlistVideoIds,
      }),
    [activePlaylistId, playlistVideoIds]
  );

  const languageText = activeSource?.provider === "youtube"
    ? (activeSource as any).language
    : undefined;

  const showPlaylistList = youtubeSource && episodeVideos.length > 1;
  const showScraperList = !showPlaylistList && streamEpisodes.length > 1;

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
        title={anime.title}
        titles={titles}
        catalogSources={sources}
        episode={episode}
        animeId={anime.id}
        malId={undefined}
        startSeconds={lib.historyFor(anime.id, anime.provider)?.positionSeconds}
        autoPlayNext={true}
        onProgress={handleProgress}
        onPlayingChange={handlePlayingChange}
        onEpisodesChange={handleEpisodesChange}
        onPlaylistChange={handlePlaylistChange}
        onEpisodeChange={(ep) => {
          setActiveIndex(ep - 1);
        }}
      />

      <section aria-labelledby="watch-info-heading" className="space-y-2">
        <h2 id="watch-info-heading" className="text-lg font-bold text-[var(--yh-text-primary)]">
          {anime.title}
        </h2>
        <p className="flex flex-wrap items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
          <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--yh-accent-text)]">
            {label}
          </span>
          <span aria-hidden="true">·</span>
          <span>Episode {episode}</span>
          {activeSource?.embeddingStatus === "allowed" && (
            <>
              <span aria-hidden="true">·</span>
              <span>Bisa diputar di dalam website</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{activeSource?.label ?? "Sumber Sub Indo"}</span>
          {languageText && (
            <>
              <span aria-hidden="true">·</span>
              <span>Bahasa: {languageText}</span>
            </>
          )}
        </p>
        {activeSource?.regionAvailability && activeSource.regionAvailability.length > 0 && (
          <p className="flex items-start gap-2 text-xs text-[var(--yh-text-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Ketersediaan wilayah: {activeSource.regionAvailability.join(", ")}. Di luar wilayah ini
            video dapat dibatasi oleh penyumber. Jika video tidak dapat diputar, coba sumber lain
            atau buka tautan sumber asli.
          </p>
        )}
        {activeSource?.sourceUrl && (
          <a
            href={activeSource.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs font-medium text-[var(--yh-accent-text)] hover:underline"
          >
            Buka sumber asli di tab baru
          </a>
        )}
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
      </section>

      {showPlaylistList && (
        <EpisodeList
          videos={episodeVideos}
          activeIndex={activeIndex}
          onSelect={(index) => playerHandleRef.current?.playVideoAt(index)}
        />
      )}

      {showScraperList && (
        <section
          aria-labelledby="anime-episode-list-heading"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
        >
          <h3
            id="anime-episode-list-heading"
            className="mb-3 text-sm font-semibold text-[var(--yh-text-primary)]"
          >
            Daftar Episode ({streamEpisodes.length})
          </h3>
          {streamEpisodes.length > 100 ? (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="anime-episode-select" className="text-xs text-[var(--yh-text-secondary)]">
                Pilih episode
              </label>
              <select
                id="anime-episode-select"
                value={episode}
                onChange={(e) => setEpisode(Number(e.target.value))}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-sm text-[var(--yh-text-primary)]"
              >
                {streamEpisodes.map((ep) => (
                  <option key={ep} value={ep}>
                    Episode {ep}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <ol className="grid max-h-72 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {streamEpisodes.map((ep) => {
                const active = ep === episode;
                return (
                  <li key={ep}>
                    <button
                      type="button"
                      onClick={() => setEpisode(ep)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-[var(--yh-radius-control)] border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] ${
                        active
                          ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                          : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                      }`}
                    >
                      <span>Episode {ep}</span>
                      {active && <span className="shrink-0 text-xs font-medium">Dipilih</span>}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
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
        Video diputar dari sumber resmi atau sumber Sub Indo yang tersedia. Iklan dari penyumber
        dapat tetap muncul. AnimeHub tidak melewati pembatasan wilayah, usia, atau izin embed.
      </p>
    </div>
  );
}
