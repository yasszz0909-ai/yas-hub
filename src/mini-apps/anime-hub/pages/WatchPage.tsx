"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as LucideIcons from "lucide-react";

const ArrowLeft = LucideIcons.ArrowLeft;
const Play = LucideIcons.Play;
const Tv = LucideIcons.Tv;
const Share2 = LucideIcons.Share2;
const Flag = LucideIcons.Flag;
const Check = LucideIcons.Check;

import AnimePlayer, { type AnimePlayerHandle } from "../components/AnimePlayer";
import { useLibrary } from "../hooks/useLibrary";
import { libraryStatusMessage } from "../services/library-service";
import { getResumeEntry, saveResumeEntry } from "../services/resume-storage";
import {
  QUALITY_OPTIONS,
  readDefaultQuality,
  saveDefaultQuality,
  type DefaultQuality,
} from "../services/quality-preference";
import type { Anime, AnimeDetail, PlayableAnime, StreamSource } from "../types";

interface WatchPageProps {
  anime: AnimeDetail;
  playable?: PlayableAnime;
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
  const [matchedTitle, setMatchedTitle] = useState<string | undefined>();
  const [matchScore, setMatchScore] = useState<number | undefined>();
  const [shareStatus, setShareStatus] = useState("");
  const [reportStatus, setReportStatus] = useState("");
  const [correctionTitle, setCorrectionTitle] = useState("");
  const [correctionStatus, setCorrectionStatus] = useState("");
  const [defaultQuality, setDefaultQuality] = useState<DefaultQuality>("auto");
  const [episode, setEpisode] = useState(() => {
    if (typeof window === "undefined") return 1;
    const ep = new URLSearchParams(window.location.search).get("ep");
    const n = ep ? Number(ep) : NaN;
    return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 1;
  });
  const [streamEpisodes, setStreamEpisodes] = useState<number[]>([]);

  useEffect(() => {
    setDefaultQuality(readDefaultQuality());
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    params.set("ep", String(episode));
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  }, [episode]);
  const [autoNext, setAutoNext] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem("anime-hub:auto-next:v1") !== "false";
    } catch {
      return true;
    }
  });
  const lib = useLibrary();

  useEffect(() => {
    try {
      window.localStorage.setItem("anime-hub:auto-next:v1", String(autoNext));
    } catch {
      // Ignore storage errors.
    }
  }, [autoNext]);

  const resumeEntry = lib.user
    ? lib.historyFor(anime.id, anime.provider)
    : getResumeEntry(anime.provider, anime.id);

  const sources = playable?.sources;
  const activeSource = sources?.[playable?.defaultSourceIndex ?? 0] as StreamSource | undefined;

  const titles = useMemo(() => {
    const list = [anime.title, anime.titleEnglish, ...anime.synonyms];
    return Array.from(new Set(list.filter((t): t is string => Boolean(t && t.trim()))));
  }, [anime.title, anime.titleEnglish, anime.synonyms]);

  const episodeLabel = `Episode ${episode}`;

  const sourceKey = `${activeSource?.provider ?? "stream"}:${(activeSource as any)?.sourceUrl ?? (activeSource as any)?.videoId ?? (activeSource as any)?.identifier ?? (activeSource as any)?.manifestUrl ?? ""}:${episode}`;

  const recordHistory = useCallback(
    (positionSeconds?: number) => {
      if (!lib.user) return;
      const now = Date.now();
      if (positionSeconds === undefined && historyRecordedForRef.current === sourceKey) return;
      if (positionSeconds !== undefined && now - lastHistoryAtRef.current < 60000) return;
      lastHistoryAtRef.current = now;
      historyRecordedForRef.current = sourceKey;
      saveResumeEntry({
        animeId: anime.id,
        provider: anime.provider,
        title: anime.title,
        coverImage: anime.coverImage,
        episodeLabel,
        positionSeconds: positionSeconds ?? 0,
      });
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
      if (playing) {
        recordHistory();
        // Statistik tontonan agregat anonim (tanpa identitas pengguna).
        void fetch("/api/anime-hub/popular", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            animeId: anime.id,
            provider: anime.provider,
            title: anime.title,
          }),
          keepalive: true,
        }).catch(() => {});
      }
    },
    [recordHistory, anime.id, anime.provider, anime.title]
  );

  // Pra-muat metadata episode berikutnya agar perpindahan terasa instan.
  const nextEpisode = episode + 1;
  const hasNextEpisode =
    streamEpisodes.length > 0
      ? streamEpisodes.some((value) => value > episode)
      : typeof anime.episodes === "number"
        ? nextEpisode <= anime.episodes
        : true;

  useEffect(() => {
    if (!hasNextEpisode) return;
    if (typeof window === "undefined") return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        title: anime.title,
        episode: String(nextEpisode),
      });
      if (anime.provider === "tenrai") params.set("malId", String(anime.id));
      if (anime.provider === "anilist") params.set("animeId", String(anime.id));
      if (anime.episodes) params.set("episodes", String(anime.episodes));
      if (anime.format) params.set("format", anime.format);
      for (const alt of titles.slice(1)) params.append("alt", alt);
      void fetch(`/api/anime/stream?${params.toString()}`, {
        cache: "force-cache",
      }).catch(() => {});
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [anime, nextEpisode, hasNextEpisode, titles]);

  const buildShareUrl = () => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams({
      view: "watch",
      p: anime.provider,
      id: String(anime.id),
      t: anime.title,
      ep: String(episode),
    });
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  };

  const handleShare = async () => {
    const url = buildShareUrl();
    if (!url) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${anime.title} — AnimeHub`,
          text: `Tonton ${anime.title} di AnimeHub.`,
          url,
        });
        setShareStatus("Tautan dibagikan.");
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareStatus("Tautan disalin.");
    } catch {
      setShareStatus("Tidak dapat membagikan tautan.");
    }
    window.setTimeout(() => setShareStatus(""), 3000);
  };

  const submitCorrection = async () => {
    const suggested = correctionTitle.trim();
    if (suggested.length < 2) {
      setCorrectionStatus("Judul minimal 2 karakter.");
      return;
    }
    setCorrectionStatus("Mengirim…");
    try {
      const response = await fetch("/api/anime-hub/title-corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId: anime.id,
          provider: anime.provider,
          currentTitle: anime.title,
          suggestedTitle: suggested,
        }),
      });
      if (response.ok) {
        setCorrectionTitle("");
        setCorrectionStatus("Koreksi terkirim. Menunggu moderasi.");
      } else {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        setCorrectionStatus(payload.error || "Gagal mengirim koreksi.");
      }
    } catch {
      setCorrectionStatus("Gagal mengirim koreksi.");
    }
  };

  const handleReport = async () => {
    setReportStatus("Mengirim…");
    try {
      const response = await fetch("/api/anime-hub/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          animeId: anime.id,
          provider: activeSource?.provider ?? "unknown",
          sourceLabel: activeSource?.label ?? "",
          episode,
          reason: matchedTitle
            ? `Episode gagal diputar (cocok: ${matchedTitle}).`
            : "Episode gagal diputar.",
        }),
      });
      setReportStatus(response.ok ? "Laporan terkirim. Terima kasih." : "Gagal mengirim laporan.");
    } catch {
      setReportStatus("Gagal mengirim laporan.");
    }
    window.setTimeout(() => setReportStatus(""), 4000);
  };

  const showScraperList = streamEpisodes.length > 1;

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
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--yh-text-secondary)]">
            Kualitas bawaan:
            <select
              value={defaultQuality}
              onChange={(event) => {
                const value = event.target.value as DefaultQuality;
                setDefaultQuality(value);
                saveDefaultQuality(value);
              }}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-2 py-1 text-xs text-[var(--yh-text-primary)]"
            >
              {QUALITY_OPTIONS.map((quality) => (
                <option key={quality} value={quality}>
                  {quality === "auto" ? "Auto" : quality}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Bagikan
          </button>
          <label className="inline-flex items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
            <input
              type="checkbox"
              checked={autoNext}
              onChange={(e) => setAutoNext(e.target.checked)}
              className="rounded border-[var(--yh-border-surface)] text-[var(--yh-accent)] focus:ring-[var(--yh-accent)]"
            />
            Putar episode berikutnya otomatis
          </label>
        </div>
      </div>

      {shareStatus && (
        <p role="status" className="text-xs text-[var(--yh-accent-text)]">
          {shareStatus}
        </p>
      )}

      <div className={`grid gap-6 ${showScraperList ? "lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start" : ""}`}>
        <div className="min-w-0 space-y-5">
          <AnimePlayer
            ref={playerHandleRef}
            title={anime.title}
            titles={titles}
            catalogSources={sources}
            episode={episode}
            animeId={anime.provider === "anilist" ? anime.id : undefined}
            malId={anime.provider === "tenrai" ? anime.id : undefined}
            totalEpisodes={anime.episodes}
            format={anime.format}
            startSeconds={resumeEntry?.positionSeconds}
            autoPlayNext={autoNext}
            onProgress={handleProgress}
            onPlayingChange={handlePlayingChange}
            onEpisodesChange={handleEpisodesChange}
            onNextEpisode={(next) => setEpisode(next)}
            onMatchedTitle={(title, score) => {
              setMatchedTitle(title);
              setMatchScore(score);
            }}
          />

          <section aria-labelledby="watch-info-heading" className="space-y-2">
            <h2 id="watch-info-heading" className="text-lg font-bold text-[var(--yh-text-primary)]">
              {anime.title}
            </h2>
            <p className="flex flex-wrap items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
              <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--yh-accent-text)]">
                Episode {episode}
              </span>
              {activeSource?.maxQuality && (
                <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2.5 py-0.5 text-xs font-medium">
                  {activeSource.maxQuality}
                </span>
              )}
            </p>

            {lib.notice && (
              <p role="status" className="text-xs text-[var(--yh-text-secondary)]">
                {lib.notice}
              </p>
            )}
            {lib.user && lib.library.status !== "ok" && libraryStatusMessage(lib.library.status) && (
              <p className="text-xs text-[var(--yh-text-muted)]">
                Riwayat tontonan belum dapat disimpan. {libraryStatusMessage(lib.library.status)}
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleReport()}
              className="mt-1 inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Laporkan episode ini
            </button>
            {reportStatus && (
              <span role="status" className="ml-2 text-xs text-[var(--yh-text-secondary)]">
                {reportStatus}
              </span>
            )}

            <div className="mt-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-3">
              <label htmlFor="title-correction-input" className="block text-xs font-medium text-[var(--yh-text-secondary)]">
                Punya judul alternatif untuk judul ini?
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <input
                  id="title-correction-input"
                  type="text"
                  value={correctionTitle}
                  onChange={(event) => setCorrectionTitle(event.target.value)}
                  placeholder="Judul alternatif"
                  className="min-w-0 flex-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-2.5 py-1.5 text-sm text-[var(--yh-text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => void submitCorrection()}
                  className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                >
                  Kirim koreksi
                </button>
              </div>
              {correctionStatus && (
                <p role="status" className="mt-1 text-xs text-[var(--yh-text-muted)]">
                  {correctionStatus}
                </p>
              )}
            </div>
          </section>

          {/* Detail episode: deskripsi dan daftar sumber */}
          <section
            aria-labelledby="episode-detail-heading"
            className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
          >
            <h3 id="episode-detail-heading" className="text-base font-semibold text-[var(--yh-text-primary)]">
              Detail Episode {episode}
            </h3>
            <p className="text-sm text-[var(--yh-text-secondary)]">
              {anime.synopsis?.trim() || "Deskripsi episode belum tersedia dari sumber metadata."}
            </p>
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--yh-text-muted)]">
                Daftar sumber tersedia
              </h4>
              {sources && sources.length > 0 ? (
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {sources.map((source, index) => {
                    const active = source === activeSource;
                    return (
                      <li
                        key={`${source.provider}-${index}`}
                        className={`flex items-center justify-between gap-2 rounded-[var(--yh-radius-control)] border px-3 py-2 text-xs ${
                          active
                            ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                            : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)]"
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          {active && <Check className="h-3 w-3" aria-hidden="true" />}
                          {source.label}
                        </span>
                        <span className="text-[10px] uppercase">
                          {source.maxQuality ?? source.provider}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-[var(--yh-text-muted)]">
                  Daftar sumber akan muncul setelah pencarian server selesai.
                </p>
              )}
            </div>
            {matchedTitle && (
              <p className="text-xs text-[var(--yh-text-muted)]">
                Sumber dicocokkan sebagai: <strong>{matchedTitle}</strong>
                {typeof matchScore === "number" ? ` (skor ${(matchScore * 100).toFixed(0)}%)` : ""}
              </p>
            )}
          </section>
        </div>

        {showScraperList && (
          <aside aria-label="Daftar episode" className="min-w-0 lg:sticky lg:top-24">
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
              {streamEpisodes.length > 120 ? (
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
                <ol className="grid max-h-72 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:max-h-[520px] lg:grid-cols-1">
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
          </aside>
        )}
      </div>

      {anime.related.length > 0 && (
        <section aria-labelledby="watch-related-heading" className="space-y-3">
          <h3 id="watch-related-heading" className="text-base font-semibold text-[var(--yh-text-primary)]">
            Rekomendasi Terkait
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-5">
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
                    width={300}
                    height={450}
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
        Video diputar lewat pemutar AnimeHub. Iklan dari pihak ketiga dapat tetap muncul.
      </p>
    </div>
  );
}
