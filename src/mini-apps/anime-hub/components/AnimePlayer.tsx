"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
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
import type { StreamSource } from "../catalog/streaming-sources";

export interface AnimePlayerProps {
  /** Daftar semua sumber streaming yang tersedia untuk anime ini. */
  sources: StreamSource[];
  /** Index sumber default yang akan dimuat pertama kali. */
  defaultSourceIndex?: number;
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
  /** Ganti sumber streaming yang sedang diputar. */
  switchSource: (index: number) => void;
}

type PlayerPhase = "loading" | "ready" | "playing" | "paused" | "ended" | "unavailable" | "error";

type ActiveSourceType = "youtube" | "dailymotion" | "archive" | "hls" | "none";

const MAX_AUTO_NEXT_ATTEMPTS = 2;
const PROGRESS_INTERVAL_MS = 20000;

/** Muat hls.js dari CDN (tidak perlu npm install). */
function loadHlsJs(): Promise<any> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("HLS.js hanya tersedia di browser."));
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  if (w.Hls) {
    return Promise.resolve(w.Hls);
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://cdn.jsdelivr.net/npm/hls.js@latest"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(w.Hls), { once: true });
      existing.addEventListener("error", () => reject(new Error("Gagal memuat hls.js.")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/hls.js@latest";
    script.async = true;
    script.addEventListener("load", () => resolve(w.Hls), { once: true });
    script.addEventListener("error", () => reject(new Error("Gagal memuat hls.js.")), {
      once: true,
    });
    document.head.appendChild(script);
  });
}

const AnimePlayer = forwardRef<AnimePlayerHandle, AnimePlayerProps>(function AnimePlayer(
  {
    sources = [],
    defaultSourceIndex = 0,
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
  const hlsRef = useRef<any | null>(null);
  const hlsMediaRef = useRef<HTMLVideoElement | null>(null);
  const dailymotionRef = useRef<HTMLIFrameElement | null>(null);
  const archiveRef = useRef<HTMLIFrameElement | null>(null);
  const autoNextAttemptsRef = useRef(0);
  const progressTimerRef = useRef<number | null>(null);

  const callbacksRef = useRef({ onPlaylistChange, onProgress, onPlayingChange });
  callbacksRef.current = { onPlaylistChange, onProgress, onPlayingChange };

  const [sourceIndex, setSourceIndex] = useState(defaultSourceIndex);
  const [phase, setPhase] = useState<PlayerPhase>(
    sources.length > 0 ? "loading" : "unavailable"
  );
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

  const activeSource = sources[sourceIndex];
  const sourceType: ActiveSourceType = activeSource?.provider ?? "none";
  const hasSource = Boolean(activeSource);

  const callbacksRef2 = useRef({ onPlaylistChange, onProgress, onPlayingChange });
  callbacksRef2.current = { onPlaylistChange, onProgress, onPlayingChange };

  const stopAllTimers = useCallback(() => {
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdownSeconds(0);
  }, []);

  const startProgressTimer = useCallback(() => {
    stopAllTimers();
    progressTimerRef.current = window.setInterval(() => {
      if (sourceType === "youtube" && playerRef.current) {
        try {
          const position = playerRef.current.getCurrentTime?.() ?? 0;
          const duration = playerRef.current.getDuration?.() ?? 0;
          if (Number.isFinite(position) && position >= 0) {
            callbacksRef2.current.onProgress?.(position, Number.isFinite(duration) ? duration : 0);
          }
        } catch {
          // ignore
        }
      }
      if (sourceType === "hls" && hlsRef.current && hlsMediaRef.current) {
        try {
          const position = hlsMediaRef.current.currentTime;
          const duration = hlsMediaRef.current.duration;
          if (Number.isFinite(position) && position >= 0) {
            callbacksRef2.current.onProgress?.(position, Number.isFinite(duration) ? duration : 0);
          }
        } catch {
          // ignore
        }
      }
    }, PROGRESS_INTERVAL_MS);
  }, [sourceType]);

  const startAutoPlayNextCountdown = useCallback(() => {
    if (!autoPlayNext || sourceType !== "youtube" || !hasNext) return;
    stopAllTimers();
    setCountdownSeconds(10);
    countdownTimerRef.current = window.setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          stopAllTimers();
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
  }, [autoPlayNext, sourceType, hasNext, stopAllTimers]);

  const syncPlaylistInfo = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      const list = player.getPlaylist?.();
      const index = player.getPlaylistIndex?.() ?? 0;
      if (Array.isArray(list) && list.length > 0) {
        callbacksRef2.current.onPlaylistChange?.(list, Math.max(0, index));
        setHasPlaylist(true);
        setHasPrev(index > 0);
        setHasNext(index < list.length - 1);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleError = useCallback(
    (code?: number, customMessage?: string) => {
      const message =
        customMessage ??
        (code !== undefined ? getYouTubeErrorMessage(code) : "Pemutar gagal memuat.");
      setErrorMessage(message);

      const canTryNext =
        sourceType === "youtube" &&
        Boolean(playerRef.current) &&
        hasNext &&
        autoNextAttemptsRef.current < MAX_AUTO_NEXT_ATTEMPTS;

      if (canTryNext && playerRef.current) {
        autoNextAttemptsRef.current += 1;
        setErrorMessage(`${message} Mencoba episode berikutnya…`);
        try {
          playerRef.current.nextVideo();
          return;
        } catch {
          // fall through
        }
      }

      setPhase("unavailable");
      setErrorMessage(
        "Seluruh sumber pada playlist ini tidak dapat diputar di halaman ini. " +
          "Pembatasan wilayah, usia, atau izin embed dari penyumber tidak dilewati."
      );
    },
    [sourceType, hasNext, autoNextAttemptsRef.current]
  );

  const handleStateChange = useCallback(
    (event: YouTubePlayerEvent) => {
      if (sourceType !== "youtube") return;
      const state = event.data;
      if (state === YOUTUBE_PLAYER_STATES.PLAYING) {
        setPhase("playing");
        setErrorMessage("");
        callbacksRef2.current.onPlayingChange?.(true);
        syncPlaylistInfo();
        startProgressTimer();
      } else if (state === YOUTUBE_PLAYER_STATES.PAUSED) {
        setPhase("paused");
        callbacksRef2.current.onPlayingChange?.(false);
        stopAllTimers();
      } else if (state === YOUTUBE_PLAYER_STATES.BUFFERING) {
        setPhase("playing");
        callbacksRef2.current.onPlayingChange?.(true);
      } else if (state === YOUTUBE_PLAYER_STATES.ENDED) {
        setPhase("ended");
        callbacksRef2.current.onPlayingChange?.(false);
        stopAllTimers();
        syncPlaylistInfo();
        if (autoPlayNext && hasNext) {
          startAutoPlayNextCountdown();
        }
      } else if (state === YOUTUBE_PLAYER_STATES.CUED) {
        syncPlaylistInfo();
      }
    },
    [sourceType, autoPlayNext, hasNext, syncPlaylistInfo, startProgressTimer, stopAllTimers, startAutoPlayNextCountdown]
  );

  const initYouTube = useCallback(async () => {
    if (sourceType !== "youtube") return;
    const validPlaylist = isValidYouTubePlaylistId(
      (activeSource as any)?.playlistId
    )
      ? (activeSource as any).playlistId
      : undefined;
    const validVideo = isValidYouTubeVideoId(
      (activeSource as any)?.videoId
    )
      ? (activeSource as any).videoId
      : undefined;
    if (!validPlaylist && !validVideo) {
      setPhase("unavailable");
      setErrorMessage("Sumber YouTube tidak valid.");
      return;
    }

    setPhase("loading");
    setErrorMessage("");
    setHasPlaylist(false);
    setHasPrev(false);
    setHasNext(false);

    try {
      const YT = await loadYouTubeIframeApi();
      if (!containerRef.current) return;

      const mount = document.createElement("div");
      mount.className = "h-full w-full";
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(mount);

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
            playerRef.current = event.target;
            setPhase("ready");
            syncPlaylistInfo();
            setVolume(event.target.getVolume());
          },
          onStateChange: handleStateChange,
          onError: (event) => {
            handleError(event.data);
          },
        },
      });
      playerRef.current = player;
    } catch (error) {
      setPhase("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal memuat pemutar YouTube."
      );
    }
  }, [
    sourceType,
    activeSource,
    startSeconds,
    syncPlaylistInfo,
    handleStateChange,
    handleError,
  ]);

  const initDailymotion = useCallback(() => {
    if (sourceType !== "dailymotion") return;
    const videoId = (activeSource as any)?.videoId;
    if (!videoId) {
      setPhase("unavailable");
      setErrorMessage("Video ID Dailymotion tidak valid.");
      return;
    }
    setPhase("loading");
    setErrorMessage("");
    if (!containerRef.current) return;

    const mount = document.createElement("div");
    mount.className = "h-full w-full";
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(mount);

    const iframe = document.createElement("iframe");
    iframe.className = "h-full w-full";
    iframe.src = `https://www.dailymotion.com/embed/video/${videoId}?autoplay=false`;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.loading = "lazy";
    mount.appendChild(iframe);
    dailymotionRef.current = iframe;

    setPhase("ready");
  }, [sourceType, activeSource]);

  const initArchive = useCallback(() => {
    if (sourceType !== "archive") return;
    const embedUrl = (activeSource as any)?.embedUrl;
    if (!embedUrl) {
      setPhase("unavailable");
      setErrorMessage("Embed URL Internet Archive tidak valid.");
      return;
    }
    setPhase("loading");
    setErrorMessage("");
    if (!containerRef.current) return;

    const mount = document.createElement("div");
    mount.className = "h-full w-full";
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(mount);

    const iframe = document.createElement("iframe");
    iframe.className = "h-full w-full";
    iframe.src = embedUrl;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.loading = "lazy";
    mount.appendChild(iframe);
    archiveRef.current = iframe;

    setPhase("ready");
  }, [sourceType, activeSource]);

  const initHls = useCallback(async () => {
    if (sourceType !== "hls") return;
    const manifestUrl = (activeSource as any)?.manifestUrl;
    if (!manifestUrl) {
      setPhase("unavailable");
      setErrorMessage("URL manifest HLS tidak valid.");
      return;
    }

    setPhase("loading");
    setErrorMessage("");

    try {
      const Hls = await loadHlsJs();
      if (!Hls.isSupported()) {
        setPhase("unavailable");
        setErrorMessage("Browser tidak mendukung HLS playback.");
        return;
      }

      if (!containerRef.current) return;

      const mount = document.createElement("div");
      mount.className = "h-full w-full";
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(mount);

      const video = document.createElement("video");
      video.className = "h-full w-full";
      video.controls = true;
      video.preload = "metadata";
      video.playsInline = true;
      mount.appendChild(video);
      hlsMediaRef.current = video;

      const hls = new Hls({
        startLevel: -1,
        capLevelToPlayerSize: true,
        enableSoftwareAES: true,
      });
      hls.loadSource(manifestUrl);
      hls.attachMedia(video);
      hlsRef.current = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setPhase("ready");
        const levels = hls.levels;
        if (levels && levels.length > 0) {
          const qualityMap: Record<number, string> = {};
          levels.forEach((level, idx) => {
            const h = level.height;
            qualityMap[idx] = h >= 1080 ? "1080p" : h >= 720 ? "720p" : h >= 480 ? "480p" : "360p";
          });
          // Store quality map for UI
        }
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case "networkError":
              setPhase("unavailable");
              setErrorMessage("Koneksi jaringan HLS gagal.");
              break;
            case "mediaError":
              setPhase("unavailable");
              setErrorMessage("Media HLS tidak dapat dimuat.");
              break;
            default:
              setPhase("error");
              setErrorMessage("Kesalahan pemutar HLS.");
              break;
          }
        }
      });

      video.addEventListener("loadedmetadata", () => {
        startProgressTimer();
      });

      video.addEventListener("ended", () => {
        setPhase("ended");
        callbacksRef2.current.onPlayingChange?.(false);
        stopAllTimers();
        if (autoPlayNext && hasNext) {
          startAutoPlayNextCountdown();
        }
      });

      video.addEventListener("play", () => {
        setPhase("playing");
        callbacksRef2.current.onPlayingChange?.(true);
        startProgressTimer();
      });

      video.addEventListener("pause", () => {
        setPhase("paused");
        callbacksRef2.current.onPlayingChange?.(false);
        stopAllTimers();
      });
    } catch (error) {
      setPhase("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal memuat pemutar HLS."
      );
    }
  }, [
    sourceType,
    activeSource,
    autoPlayNext,
    hasNext,
    startProgressTimer,
    stopAllTimers,
    startAutoPlayNextCountdown,
  ]);

  // Initialize player when source changes
  useEffect(() => {
    stopAllTimers();
    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    }
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch {
        // ignore
      }
      hlsRef.current = null;
    }
    dailymotionRef.current = null;
    archiveRef.current = null;

    setPhase(hasSource ? "loading" : "unavailable");
    setErrorMessage("");

    switch (sourceType) {
      case "youtube":
        void initYouTube();
        break;
      case "dailymotion":
        initDailymotion();
        break;
      case "archive":
        initArchive();
        break;
      case "hls":
        void initHls();
        break;
      default:
        setPhase("unavailable");
        setErrorMessage("Tidak ada sumber streaming yang tersedia.");
        break;
    }
  }, [sourceType, activeSource, initYouTube, initDailymotion, initArchive, initHls, stopAllTimers, hasSource]);

  useEffect(() => {
    return () => {
      stopAllTimers();
      callbacksRef2.current.onPlayingChange?.(false);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      if (hlsRef.current) {
        try {
          hlsRef.current.destroy();
        } catch {
          // ignore
        }
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
    };
  }, []);

  const withPlayer = useCallback((action: (player: YouTubePlayerLike) => void) => {
    const player = playerRef.current;
    if (!player) return;
    try {
      action(player);
    } catch {
      // ignore
    }
  }, []);

  const switchSource = useCallback(
    (index: number) => {
      if (index < 0 || index >= sources.length) return;
      setSourceIndex(index);
    },
    [sources.length]
  );

  const playVideoAt = useCallback(
    (index: number) => {
      withPlayer((player) => {
        if (typeof player.playVideoAt === "function") player.playVideoAt(index);
      });
    },
    [withPlayer]
  );

  const nextVideo = useCallback(() => {
    withPlayer((player) => player.nextVideo());
  }, [withPlayer]);

  const previousVideo = useCallback(() => {
    withPlayer((player) => player.previousVideo());
  }, [withPlayer]);

  const toggleMute = () => {
    if (sourceType === "youtube") {
      withPlayer((player) => {
        if (muted) {
          player.unMute();
          setMuted(false);
        } else {
          player.mute();
          setMuted(true);
        }
      });
    } else if (sourceType === "hls" && hlsMediaRef.current) {
      hlsMediaRef.current.muted = !muted;
      setMuted(!muted);
    }
  };

  const changeVolume = (next: number) => {
    setVolume(next);
    if (sourceType === "youtube") {
      withPlayer((player) => {
        player.setVolume(next);
        if (next > 0 && muted) {
          player.unMute();
          setMuted(false);
        }
      });
    } else if (sourceType === "hls" && hlsMediaRef.current) {
      hlsMediaRef.current.volume = next / 100;
      if (next > 0 && muted) {
        hlsMediaRef.current.muted = false;
        setMuted(false);
      }
    }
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
      // ignore
    }
  };

  const reload = () => {
    switch (sourceType) {
      case "youtube":
        void initYouTube();
        break;
      case "dailymotion":
        initDailymotion();
        break;
      case "archive":
        initArchive();
        break;
      case "hls":
        void initHls();
        break;
      default:
        break;
    }
  };

  const controlButton =
    "inline-flex items-center justify-center rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-2 text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-40";

  const statusLabel: Record<PlayerPhase, string> = {
    loading: "Memuat pemutar…",
    ready: "Pemutar siap",
    playing: "Sedang diputar",
    paused: "Dijeda",
    ended: "Selesai",
    unavailable: "Sumber tidak tersedia",
    error: "Gagal memuat pemutar",
  };

  const sourceLabel: Record<string, string> = {
    youtube: "YouTube",
    dailymotion: "Dailymotion",
    archive: "Internet Archive",
    hls: "HLS Stream",
  };

  const availableQualities = useMemo(() => {
    if (sourceType === "youtube" && playerRef.current?.getAvailableQualityLevels) {
      try {
        return playerRef.current.getAvailableQualityLevels();
      } catch {
        return [];
      }
    }
    return [];
  }, [sourceType]);

  const setPlaybackQuality = (q: string) => {
    setQuality(q);
    if (sourceType === "youtube" && playerRef.current?.setPlaybackQualityRange) {
      try {
        if (q === "auto") {
          playerRef.current.setPlaybackQualityRange({ min: "small", max: "hd1080" });
        } else {
          const map: Record<string, string> = {
            hd1080: "hd1080",
            hd720: "hd720",
            large: "hd720",
            medium: "medium",
            small: "small",
          };
          const target = map[q] ?? "medium";
          playerRef.current.setPlaybackQualityRange({ min: target, max: target });
        }
      } catch {
        // ignore
      }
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

  return (
    <div className="space-y-3">
      {/* Source selector */}
      {sources.length > 1 && (
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--yh-text-secondary)]">Sumber:</span>
          {sources.map((src, idx) => (
            <button
              key={`${src.provider}-${idx}`}
              type="button"
              onClick={() => switchSource(idx)}
              aria-pressed={sourceIndex === idx}
              className={`rounded-[var(--yh-radius-control)] border px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] ${
                sourceIndex === idx
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
              }`}
            >
              {sourceLabel[src.provider] ?? src.provider}
              {src.embeddingStatus === "allowed" ? (
                <span className="ml-1 h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              ) : null}
            </button>
          ))}
        </div>
      )}

      <div
        ref={wrapperRef}
        className="relative aspect-video w-full overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-black"
      >
        <div ref={containerRef} className="absolute inset-0 h-full w-full" />

        {!hasSource && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-slate-200">
            <AlertTriangle className="h-8 w-8" aria-hidden="true" />
            <p className="text-sm font-medium">Sumber streaming belum tersedia.</p>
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

        {hasSource && sourceType === "youtube" && (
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

        {hasSource && sourceType !== "youtube" && (
          <div className="flex flex-wrap items-center gap-2">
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

      {phase === "ended" && countdownSeconds > 0 && sourceType === "youtube" && (
        <p className="text-xs text-[var(--yh-text-muted)]">
          Otomatis putar episode berikutnya dalam {countdownSeconds} detik
        </p>
      )}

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
        Video diputar langsung dari sumber resmi. Iklan dari penyumber dapat tetap muncul.
        AnimeHub tidak melewati pembatasan wilayah, usia, atau izin embed.
      </p>
    </div>
  );
});

export default AnimePlayer;