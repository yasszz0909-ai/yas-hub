"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  Maximize,
  Menu,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  YOUTUBE_PLAYER_STATES,
  buildPlayerVars,
  getYouTubeErrorMessage,
  loadYouTubeIframeApi,
  type YouTubePlayerEvent,
  type YouTubePlayerLike,
} from "../providers/video/youtube-player";
import { isValidYouTubePlaylistId, isValidYouTubeVideoId } from "../utils/validation";

export interface AnimePlayerProps {
  playlistId?: string;
  videoId?: string;
  title: string;
  startSeconds?: number;
  autoPlayNext?: boolean;
  onPlaylistChange?: (videoIds: string[], activeIndex: number) => void;
  onProgress?: (positionSeconds: number, durationSeconds: number) => void;
  onPlayingChange?: (playing: boolean) => void;
}

export interface AnimePlayerHandle {
  playVideoAt: (index: number) => void;
  nextVideo: () => void;
  previousVideo: () => void;
}

type PlayerPhase = "loading" | "ready" | "playing" | "paused" | "ended" | "unavailable" | "error";

const MAX_AUTO_NEXT_ATTEMPTS = 2;
const PROGRESS_INTERVAL_MS = 20000;

const AnimePlayer = forwardRef<AnimePlayerHandle, AnimePlayerProps>(function AnimePlayer(
  {
    playlistId,
    videoId,
    title,
    startSeconds,
    autoPlayNext = true,
    onPlaylistChange,
    onProgress,
    onPlayingChange,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YouTubePlayerLike | null>(null);
  const autoNextAttemptsRef = useRef(0);
  const progressTimerRef = useRef<number | null>(null);

  const callbacksRef = useRef({ onPlaylistChange, onProgress, onPlayingChange });
  callbacksRef.current = { onPlaylistChange, onProgress, onPlayingChange };

  const validPlaylist = isValidYouTubePlaylistId(playlistId) ? playlistId : undefined;
  const validVideo = isValidYouTubeVideoId(videoId) ? videoId : undefined;
  const hasSource = Boolean(validPlaylist || validVideo);
  const sourceKey = validPlaylist ? `playlist:${validPlaylist}` : validVideo ? `video:${validVideo}` : "none";

  const [reloadToken, setReloadToken] = useState(0);
  const [phase, setPhase] = useState<PlayerPhase>(hasSource ? "loading" : "unavailable");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [quality, setQuality] = useState("auto");
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const [hasPlaylist, setHasPlaylist] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [hasNext, setHasNext] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(0);
  const countdownTimerRef = useRef<number | null>(null);


  const syncPlaylistInfo = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      const list = player.getPlaylist?.();
      const index = player.getPlaylistIndex?.() ?? 0;
      if (Array.isArray(list) && list.length > 0) {
        callbacksRef.current.onPlaylistChange?.(list, Math.max(0, index));
        const inPlaylist = Boolean(validPlaylist);
        setHasPlaylist(inPlaylist);
        setHasPrev(inPlaylist && index > 0);
        setHasNext(inPlaylist && index < list.length - 1);
      }
    } catch {
      // getPlaylist can throw before the player is cued; safely ignore.
    }
  }, [validPlaylist]);

  const stopProgressTimer = useCallback(() => {
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  }, []);

  const stopCountdownTimer = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdownSeconds(0);
  }, []);

  const startAutoPlayNextCountdown = useCallback(() => {
    if (!autoPlayNext || !hasNext) return;
    stopCountdownTimer();
    setCountdownSeconds(10);
    countdownTimerRef.current = window.setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          stopCountdownTimer();
          const player = playerRef.current;
          if (player) {
            try {
              player.nextVideo();
            } catch {
              // ignore
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [autoPlayNext, hasNext, stopCountdownTimer]);

  const startProgressTimer = useCallback(() => {
    stopProgressTimer();
    progressTimerRef.current = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const position = player.getCurrentTime?.() ?? 0;
        const duration = player.getDuration?.() ?? 0;
        if (Number.isFinite(position) && position >= 0) {
          callbacksRef.current.onProgress?.(position, Number.isFinite(duration) ? duration : 0);
        }
      } catch {
        // Ignore transient player errors.
      }
    }, PROGRESS_INTERVAL_MS);
  }, [stopProgressTimer]);

  // Initialize the player once per source. Callbacks are read via refs so re-renders never re-init.
  useEffect(() => {
    if (!hasSource || !containerRef.current) {
      setPhase(hasSource ? "loading" : "unavailable");
      return;
    }

    let cancelled = false;
    const containerEl = containerRef.current;
    queueMicrotask(() => {
      if (cancelled) return;
      setPhase("loading");
      setErrorMessage("");
      setHasPlaylist(false);
      setHasPrev(false);
      setHasNext(false);
    });
    autoNextAttemptsRef.current = 0;

    const handleError = (code: number) => {
      const message = getYouTubeErrorMessage(code);
      const player = playerRef.current;
      let playlistLength = 0;
      let playlistIndex = 0;
      try {
        playlistLength = player?.getPlaylist?.()?.length ?? 0;
        playlistIndex = player?.getPlaylistIndex?.() ?? 0;
      } catch {
        playlistLength = 0;
      }

      const canTryNext =
        Boolean(validPlaylist) &&
        Boolean(player) &&
        playlistLength > 1 &&
        playlistIndex < playlistLength - 1 &&
        autoNextAttemptsRef.current < MAX_AUTO_NEXT_ATTEMPTS;

      if (canTryNext && player) {
        autoNextAttemptsRef.current += 1;
        setErrorMessage(`${message} Mencoba episode berikutnya...`);
        try {
          player.nextVideo();
          return;
        } catch {
          // Fall through to unavailable state if nextVideo is not possible.
        }
      }

      if (canTryNext) {
        setPhase("unavailable");
        setErrorMessage(
          "Seluruh episode pada playlist ini tidak dapat diputar di halaman ini. " +
            "Pembatasan wilayah, usia, atau izin embed dari YouTube tidak dilewati."
        );
        return;
      }

      setPhase("unavailable");
      setErrorMessage(message);
    };

    const handleStateChange = (event: YouTubePlayerEvent) => {
      if (cancelled) return;
      const state = event.data;
      if (state === YOUTUBE_PLAYER_STATES.PLAYING) {
        setPhase("playing");
        setErrorMessage("");
        callbacksRef.current.onPlayingChange?.(true);
        syncPlaylistInfo();
        startProgressTimer();
      } else if (state === YOUTUBE_PLAYER_STATES.PAUSED) {
        setPhase("paused");
        callbacksRef.current.onPlayingChange?.(false);
        stopProgressTimer();
      } else if (state === YOUTUBE_PLAYER_STATES.BUFFERING) {
        setPhase("playing");
        callbacksRef.current.onPlayingChange?.(true);
      } else if (state === YOUTUBE_PLAYER_STATES.ENDED) {
        setPhase("ended");
        callbacksRef.current.onPlayingChange?.(false);
        stopProgressTimer();
        syncPlaylistInfo();
        if (autoPlayNext && hasNext && playerRef.current) {
          startAutoPlayNextCountdown();
        }
      } else if (state === YOUTUBE_PLAYER_STATES.CUED) {
        syncPlaylistInfo();
      }
    };

    const init = async () => {
      try {
        const YT = await loadYouTubeIframeApi();
        if (cancelled || !containerEl) return;

        // Fresh element per attempt so a reload does not collide with an old iframe.
        const mount = document.createElement("div");
        mount.className = "h-full w-full";
        containerEl.innerHTML = "";
        containerEl.appendChild(mount);

        const player = new YT.Player(mount, {
          width: "100%",
          height: "100%",
          ...(validVideo ? { videoId: validVideo } : {}),
          playerVars: {
            ...buildPlayerVars(Boolean(validPlaylist)),
            ...(validPlaylist ? { list: validPlaylist } : {}),
            origin: window.location.origin,
            ...(startSeconds && startSeconds > 5 ? { start: Math.floor(startSeconds) } : {}),
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              playerRef.current = event.target;
              setPhase("ready");
              syncPlaylistInfo();
              setVolume(event.target.getVolume());
            },
            onStateChange: handleStateChange,
            onError: (event) => {
              if (cancelled) return;
              handleError(event.data);
            },
          },
        });
        playerRef.current = player;
      } catch (error) {
        if (cancelled) return;
        setPhase("error");
        setErrorMessage(
          error instanceof Error ? error.message : "Gagal memuat pemutar YouTube."
        );
      }
    };

    void init();

    return () => {
      cancelled = true;
      stopProgressTimer();
      stopCountdownTimer();
      callbacksRef.current.onPlayingChange?.(false);
      const player = playerRef.current;
      playerRef.current = null;
      if (player) {
        try {
          player.destroy();
        } catch {
          // Ignore destroy errors from iframes already removed.
        }
      }
      if (containerEl) {
        containerEl.innerHTML = "";
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey, reloadToken]);

  const withPlayer = useCallback((action: (player: YouTubePlayerLike) => void) => {
    const player = playerRef.current;
    if (!player) return;
    try {
      action(player);
    } catch {
      // Ignore player command errors.
    }
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      playVideoAt: (index: number) =>
        withPlayer((player) => {
          if (typeof player.playVideoAt === "function") player.playVideoAt(index);
        }),
      nextVideo: () => withPlayer((player) => player.nextVideo()),
      previousVideo: () => withPlayer((player) => player.previousVideo()),
    }),
    [withPlayer]
  );

  const toggleMute = () => {
    withPlayer((player) => {
      if (muted) {
        player.unMute();
        setMuted(false);
      } else {
        player.mute();
        setMuted(true);
      }
    });
  };

  const changeVolume = (next: number) => {
    setVolume(next);
    withPlayer((player) => {
      player.setVolume(next);
      if (next > 0 && muted) {
        player.unMute();
        setMuted(false);
      }
    });
  };

  const goNext = () => {
    withPlayer((player) => player.nextVideo());
  };

  const goPrev = () => {
    withPlayer((player) => player.previousVideo());
  };

  const toggleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen();
      } else {
        void el.requestFullscreen?.();
      }
    } catch {
      // Fullscreen may be blocked by the browser.
    }
  };

  const reload = () => setReloadToken((n) => n + 1);

  const availableQualities = useMemo(() => {
    const player = playerRef.current;
    if (!player?.getAvailableQualityLevels) return [];
    try {
      return player.getAvailableQualityLevels();
    } catch {
      return [];
    }
  }, []);

  const setPlaybackQuality = (q: string) => {
    setQuality(q);
    const player = playerRef.current;
    if (!player?.setPlaybackQualityRange) return;
    try {
      if (q === "auto") {
        player.setPlaybackQualityRange({ min: "small", max: "hd1080" });
      } else {
        const map: Record<string, string> = {
          hd1080: "hd1080",
          hd720: "hd720",
          large: "hd720",
          medium: "medium",
          small: "small",
        };
        const target = map[q] ?? "medium";
        player.setPlaybackQualityRange({ min: target, max: target });
      }
    } catch {
      // ignore
    }
    setQualityMenuOpen(false);
  };

  const qualityLabel: Record<string, string> = {
    auto: "Otomatis",
    hd1080: "1080p",
    hd720: "720p",
    large: "720p",
    medium: "480p",
    small: "360p",
  };

  const controlButton =
    "inline-flex items-center justify-center rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-2 text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-40";

  const statusLabel: Record<PlayerPhase, string> = {
    loading: "Memuat pemutar...",
    ready: "Pemutar siap",
    playing: "Sedang diputar",
    paused: "Dijeda",
    ended: "Selesai",
    unavailable: "Video tidak tersedia",
    error: "Gagal memuat pemutar",
  };

  return (
    <div className="space-y-3">
      <div
        ref={wrapperRef}
        className="relative aspect-video w-full overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-black"
      >
        <div ref={containerRef} className="absolute inset-0 h-full w-full" />

        {!hasSource && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-slate-200">
            <AlertTriangle className="h-8 w-8" aria-hidden="true" />
            <p className="text-sm font-medium">Sumber video resmi belum tersedia.</p>
          </div>
        )}

        {hasSource && phase === "loading" && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-slate-100"
          >
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
            <span className="text-xs">{statusLabel.loading}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 text-xs text-[var(--yh-text-secondary)]"
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              phase === "playing"
                ? "bg-emerald-500"
                : phase === "unavailable" || phase === "error"
                  ? "bg-red-500"
                  : "bg-[var(--yh-text-muted)]"
            }`}
            aria-hidden="true"
          />
          {statusLabel[phase]}
        </p>

        {phase === "ended" && countdownSeconds > 0 && (
          <p className="text-xs text-[var(--yh-text-muted)]">
            Otomatis putar episode berikutnya dalam {countdownSeconds} detik
          </p>
        )}

        {hasSource && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => withPlayer((p) => p.playVideo())}
              disabled={phase === "loading" || phase === "unavailable" || phase === "error"}
              aria-label="Putar"
              className={controlButton}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => withPlayer((p) => p.pauseVideo())}
              disabled={phase === "loading" || phase === "unavailable" || phase === "error"}
              aria-label="Jeda"
              className={controlButton}
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
            </button>
            {hasPlaylist && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={!hasPrev}
                  aria-label="Episode sebelumnya"
                  className={controlButton}
                >
                  <SkipBack className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={!hasNext}
                  aria-label="Episode berikutnya"
                  className={controlButton}
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Nyalakan suara" : "Bisukan suara"}
              aria-pressed={muted}
              className={controlButton}
            >
              {muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <label htmlFor="anime-player-volume" className="sr-only">
              Volume
            </label>
            <input
              id="anime-player-volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={muted ? 0 : volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              aria-label="Volume"
              className="h-2 w-24 accent-[var(--yh-accent)]"
            />
            <div
              className="relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setQualityMenuOpen((o) => !o)}
                aria-label="Pilihan kualitas video"
                className={controlButton}
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline ml-1 text-[10px] font-medium">
                  {qualityLabel[quality] ?? quality}
                </span>
              </button>
              {qualityMenuOpen && availableQualities.length > 0 && (
                <div className="absolute bottom-full left-0 mb-2 w-24 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] py-1 z-10">
                  <button
                    type="button"
                    onClick={() => setPlaybackQuality("auto")}
                    className={`w-full text-left px-3 py-1.5 text-xs transition-colors hover:bg-[var(--yh-bg-muted)] ${
                      quality === "auto" ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]" : "text-[var(--yh-text-secondary)]"
                    }`}
                  >
                    {qualityLabel.auto}
                  </button>
                  {availableQualities.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setPlaybackQuality(q)}
                      className={`w-full text-left px-3 py-1.5 text-xs transition-colors hover:bg-[var(--yh-bg-muted)] ${
                        quality === q ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]" : "text-[var(--yh-text-secondary)]"
                      }`}
                    >
                      {qualityLabel[q] ?? q}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Layar penuh"
              className={controlButton}
            >
              <Maximize className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={reload}
              aria-label={`Muat ulang pemutar untuk ${title}`}
              className={controlButton}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <p className="text-xs text-[var(--yh-text-muted)]">
        Video diputar langsung dari YouTube. Iklan dari YouTube dapat tetap muncul. AnimeHub tidak
        melewati pembatasan wilayah, usia, atau izin embed.
      </p>
    </div>
  );
});

export default AnimePlayer;
