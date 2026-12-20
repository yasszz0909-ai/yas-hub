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
import * as LucideIcons from "lucide-react";
import type { StreamSource, SubtitleTrack } from "../catalog/streaming-sources";
import {
  YOUTUBE_PLAYER_STATES,
  buildPlayerVars,
  getYouTubeErrorMessage,
  loadYouTubeIframeApi,
  type YouTubePlayerEvent,
} from "../providers/video/youtube-player";

const ArrowLeft = LucideIcons.ArrowLeft;
const Info = LucideIcons.Info;
const Play = LucideIcons.Play;
const SkipForward = LucideIcons.SkipForward;
const Timer = LucideIcons.Timer;
const Tv = LucideIcons.Tv;
const Maximize = LucideIcons.Maximize;
const Menu = LucideIcons.Menu;
const Pause = LucideIcons.Pause;
const RotateCcw = LucideIcons.RotateCcw;
const SkipBack = LucideIcons.SkipBack;
const Volume2 = LucideIcons.Volume2;
const VolumeX = LucideIcons.VolumeX;
const Loader2 = LucideIcons.Loader2;
const AlertTriangle = LucideIcons.AlertTriangle;
const Download = LucideIcons.Download;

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
  /** Muat ulang sumber saat ini. */
  reload: () => void;
}

type PlayerPhase = "loading" | "ready" | "playing" | "paused" | "ended" | "unavailable" | "error";

type ActiveSourceType = "youtube" | "dailymotion" | "archive" | "hls" | "proxy" | "none";

const MAX_AUTO_NEXT_ATTEMPTS = 2;
const PROGRESS_INTERVAL_MS = 20000;
const FAILOVER_TIMEOUT_MS = 4000; // Coba sumber berikutnya jika tidak ada frame dalam 4 detik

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

const qualityLabel: Record<string, string> = {
  auto: "Otomatis",
  hd1080: "1080p",
  hd720: "720p",
  large: "720p",
  medium: "480p",
  small: "360p",
};

/**
 * Muat Artplayer dari CDN (tidak perlu npm install).
 * Artplayer mendukung HLS, DASH, MP4, dan subtitle track bawaan.
 */
function loadArtplayer(): Promise<any> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Artplayer hanya tersedia di browser."));
  }
  const w = window as any;
  if (w.Artplayer) {
    return Promise.resolve(w.Artplayer);
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://cdn.jsdelivr.net/npm/artplayer@latest"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(w.Artplayer), { once: true });
      existing.addEventListener("error", () => reject(new Error("Gagal memuat Artplayer.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/artplayer@latest";
    script.async = true;
    script.addEventListener("load", () => resolve(w.Artplayer), { once: true });
    script.addEventListener("error", () => reject(new Error("Gagal memuat Artplayer.")), { once: true });
    document.head.appendChild(script);
  });
}

/**
 * Muat HLS.js dari CDN (untuk .m3u8).
 */
function loadHlsJs(): Promise<any> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("HLS.js hanya tersedia di browser."));
  }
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
      existing.addEventListener("error", () => reject(new Error("Gagal memuat HLS.js.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/hls.js@latest";
    script.async = true;
    script.addEventListener("load", () => resolve(w.Hls), { once: true });
    script.addEventListener("error", () => reject(new Error("Gagal memuat HLS.js.")), { once: true });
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

  const artplayerRef = useRef<any | null>(null);
  const hlsRef = useRef<any | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const youtubeRef = useRef<any | null>(null);

  const [sourceIndex, setSourceIndex] = useState(defaultSourceIndex);
  const [phase, setPhase] = useState<PlayerPhase>(
    sources.length > 0 ? "loading" : "unavailable"
  );
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [quality, setQuality] = useState("auto");
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const [ccMenuOpen, setCCMenuOpen] = useState(false);
  const [activeSubtitle, setActiveSubtitle] = useState<SubtitleTrack | null>(null);
  const [hasNext, setHasNext] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(0);
  const countdownTimerRef = useRef<number | null>(null);
  const failoverTimerRef = useRef<number | null>(null);
  const autoNextAttemptsRef = useRef(0);

  const callbacksRef = useRef({ onPlaylistChange, onProgress, onPlayingChange });
  callbacksRef.current = { onPlaylistChange, onProgress, onPlayingChange };

  const activeSource = sources[sourceIndex];
  const sourceType: ActiveSourceType = activeSource?.provider ?? "none";
  const hasSource = Boolean(activeSource);

  const callbacksRef2 = useRef({ onPlaylistChange, onProgress, onPlayingChange });
  callbacksRef2.current = { onPlaylistChange, onProgress, onPlayingChange };

  const progressTimerRef = useRef<number | null>(null);

  const stopAllTimers = useCallback(() => {
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (failoverTimerRef.current !== null) {
      window.clearInterval(failoverTimerRef.current);
      failoverTimerRef.current = null;
    }
    setCountdownSeconds(0);
  }, []);

  const startFailoverTimer = useCallback(() => {
    stopAllTimers();
    failoverTimerRef.current = window.setTimeout(() => {
      const nextIndex = sourceIndex + 1;
      if (nextIndex < sources.length) {
        setErrorMessage("Sumber tidak merespons, mencoba sumber berikutnya…");
        setSourceIndex(nextIndex);
      } else {
        setPhase("unavailable");
        setErrorMessage("Semua sumber streaming telah dicoba. Tidak ada sumber yang dapat diputar.");
      }
    }, FAILOVER_TIMEOUT_MS);
  }, [sourceIndex, sources.length, stopAllTimers]);

  const startProgressTimer = useCallback(() => {
    stopAllTimers();
    progressTimerRef.current = window.setInterval(() => {
      if (videoRef.current) {
        try {
          const position = videoRef.current.currentTime;
          const duration = videoRef.current.duration;
          if (Number.isFinite(position) && position >= 0) {
            callbacksRef2.current.onProgress?.(position, Number.isFinite(duration) ? duration : 0);
          }
        } catch {
          // ignore
        }
      }
    }, PROGRESS_INTERVAL_MS);
  }, []);

  const startAutoPlayNextCountdown = useCallback(() => {
    if (!autoPlayNext || !hasNext) return;
    stopAllTimers();
    setCountdownSeconds(10);
    countdownTimerRef.current = window.setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          stopAllTimers();
          if (videoRef.current) {
            try {
              videoRef.current.currentTime = videoRef.current.duration;
              videoRef.current.dispatchEvent(new Event("ended"));
            } catch {
              // ignore
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [autoPlayNext, hasNext, stopAllTimers]);

  const destroyPlayer = useCallback(() => {
    if (artplayerRef.current) {
      try {
        artplayerRef.current.destroy();
      } catch {
        // ignore
      }
      artplayerRef.current = null;
    }
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch {
        // ignore
      }
      hlsRef.current = null;
    }
    if (youtubeRef.current) {
      try {
        youtubeRef.current.destroy();
      } catch {
        // ignore
      }
      youtubeRef.current = null;
    }
    if (containerRef.current) {
      containerRef.current.innerHTML = "";
    }
    videoRef.current = null;
  }, []);

  const initVideoElement = useCallback((src: string, contentType: "hls" | "mp4") => {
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
    videoRef.current = video;

    // Tambahkan subtitle track jika ada
    const subs = activeSource?.subtitles?.filter((s) => s.url && s.url.trim() !== "") ?? [];
    subs.forEach((sub, idx) => {
      const track = document.createElement("track");
      track.kind = "subtitles";
      track.label = sub.label;
      track.srclang = sub.lang;
      track.src = sub.url;
      track.default = sub.isDefault;
      video.appendChild(track);
    });

    if (contentType === "hls") {
      loadHlsJs().then((Hls) => {
        if (!Hls.isSupported()) {
          setPhase("unavailable");
          setErrorMessage("Browser tidak mendukung HLS playback.");
          return;
        }
        const hls = new Hls({
          startLevel: -1,
          capLevelToPlayerSize: true,
          enableSoftwareAES: true,
        });
        hls.loadSource(src);
        hls.attachMedia(video);
        hlsRef.current = hls;

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setPhase("ready");
          startProgressTimer();
          stopAllTimers(); // Berhasil dimuat, hentikan failover timer
        });

        hls.on(Hls.Events.ERROR, (event: string, data: any) => {
          if (data.fatal) {
            setPhase("unavailable");
            setErrorMessage("Koneksi jaringan HLS gagal.");
            startFailoverTimer();
          }
        });

        video.addEventListener("loadedmetadata", () => {
          setPhase("ready");
          startProgressTimer();
          stopAllTimers();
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

        video.addEventListener("error", () => {
          setPhase("error");
          setErrorMessage("Video tidak dapat dimuat.");
          startFailoverTimer();
        });
      }).catch((err) => {
        setPhase("error");
        setErrorMessage(err instanceof Error ? err.message : "Gagal memuat HLS.");
        startFailoverTimer();
      });
    } else {
      // MP4 langsung
      video.src = src;
      video.addEventListener("loadedmetadata", () => {
        setPhase("ready");
        startProgressTimer();
        stopAllTimers();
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
      video.addEventListener("error", () => {
        setPhase("error");
        setErrorMessage("Video tidak dapat dimuat.");
        startFailoverTimer();
      });
    }
  }, [activeSource, autoPlayNext, hasNext, startProgressTimer, stopAllTimers, startAutoPlayNextCountdown, startFailoverTimer]);

  const initYouTube = useCallback(async () => {
    const src = activeSource as any;
    const validPlaylist = src?.playlistId ? src.playlistId : undefined;
    const validVideo = src?.videoId ? src.videoId : undefined;
    if (!validPlaylist && !validVideo) {
      setPhase("unavailable");
      setErrorMessage("Sumber YouTube tidak valid.");
      return;
    }

    setPhase("loading");
    setErrorMessage("");
    if (!containerRef.current) return;

    const mount = document.createElement("div");
    mount.className = "h-full w-full";
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(mount);

    try {
      const YT = await loadYouTubeIframeApi();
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
          onReady: (event: any) => {
            youtubeRef.current = event.target;
            setPhase("ready");
            stopAllTimers();
            setVolume(event.target.getVolume());
          },
          onStateChange: (event: any) => {
            const state = event.data;
            if (state === YOUTUBE_PLAYER_STATES.PLAYING) {
              setPhase("playing");
              setErrorMessage("");
              callbacksRef2.current.onPlayingChange?.(true);
              startProgressTimer();
            } else if (state === YOUTUBE_PLAYER_STATES.PAUSED) {
              setPhase("paused");
              callbacksRef2.current.onPlayingChange?.(false);
              stopAllTimers();
            } else if (state === YOUTUBE_PLAYER_STATES.ENDED) {
              setPhase("ended");
              callbacksRef2.current.onPlayingChange?.(false);
              stopAllTimers();
              if (autoPlayNext && hasNext) {
                startAutoPlayNextCountdown();
              }
            }
          },
          onError: (event: any) => {
            setPhase("unavailable");
            setErrorMessage(getYouTubeErrorMessage(event.data));
            startFailoverTimer();
          },
        },
      });
    } catch (error) {
      setPhase("error");
      setErrorMessage(error instanceof Error ? error.message : "Gagal memuat pemutar YouTube.");
      startFailoverTimer();
    }
  }, [activeSource, startSeconds, autoPlayNext, hasNext, startProgressTimer, stopAllTimers, startAutoPlayNextCountdown, startFailoverTimer]);

  const initArchive = useCallback(() => {
    const src = activeSource as any;
    const embedUrl = src?.embedUrl;
    const videoUrl = src?.videoUrl;
    if (!embedUrl && !videoUrl) {
      setPhase("unavailable");
      setErrorMessage("Sumber Internet Archive tidak valid.");
      return;
    }

    setPhase("loading");
    setErrorMessage("");
    if (!containerRef.current) return;

    const mount = document.createElement("div");
    mount.className = "h-full w-full";
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(mount);

    // Coba video MP4 langsung dulu, fallback ke embed iframe
    if (videoUrl) {
      initVideoElement(videoUrl, "mp4");
    } else {
      const iframe = document.createElement("iframe");
      iframe.className = "h-full w-full";
      iframe.src = embedUrl;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      iframe.loading = "lazy";
      mount.appendChild(iframe);
      setPhase("ready");
      stopAllTimers();
    }
  }, [activeSource, initVideoElement, stopAllTimers]);

  const initProxy = useCallback(() => {
    const src = activeSource as any;
    const videoUrl = src?.videoUrl;
    const contentType = src?.contentType ?? "hls";
    if (!videoUrl) {
      setPhase("unavailable");
      setErrorMessage("URL proxy video tidak tersedia.");
      return;
    }
    initVideoElement(videoUrl, contentType);
  }, [activeSource, initVideoElement]);

  // Initialize player when source changes
  useEffect(() => {
    destroyPlayer();
    setPhase(hasSource ? "loading" : "unavailable");
    setErrorMessage("");

    switch (sourceType) {
      case "youtube":
        void initYouTube();
        break;
      case "archive":
        initArchive();
        break;
      case "hls":
      case "proxy":
        initProxy();
        break;
      default:
        setPhase("unavailable");
        setErrorMessage("Tidak ada sumber streaming yang tersedia.");
        break;
    }
  }, [sourceType, activeSource, initYouTube, initArchive, initProxy, destroyPlayer, hasSource]);

  useEffect(() => {
    return () => {
      stopAllTimers();
      callbacksRef2.current.onPlayingChange?.(false);
      destroyPlayer();
    };
  }, [stopAllTimers, destroyPlayer]);

  const withArtplayer = useCallback((action: (player: any) => void) => {
    const player = artplayerRef.current;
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

  const playVideoAt = useCallback((index: number) => {
    // Untuk YouTube playlist
    if (youtubeRef.current && typeof youtubeRef.current.playVideoAt === "function") {
      youtubeRef.current.playVideoAt(index);
    }
  }, [youtubeRef.current]);

  const nextVideo = useCallback(() => {
    if (youtubeRef.current && typeof youtubeRef.current.nextVideo === "function") {
      youtubeRef.current.nextVideo();
    } else if (videoRef.current) {
      // Untuk HLS/MP4, pindah ke sumber berikutnya jika ada
      const nextIndex = sourceIndex + 1;
      if (nextIndex < sources.length) {
        setSourceIndex(nextIndex);
      }
    }
  }, [youtubeRef.current, sourceIndex, sources.length]);

  const previousVideo = useCallback(() => {
    if (youtubeRef.current && typeof youtubeRef.current.previousVideo === "function") {
      youtubeRef.current.previousVideo();
    }
  }, [youtubeRef.current]);

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setMuted(videoRef.current.muted);
    }
  };

  const changeVolume = (next: number) => {
    setVolume(next);
    if (videoRef.current) {
      videoRef.current.volume = next / 100;
      if (next > 0 && muted) {
        videoRef.current.muted = false;
        setMuted(false);
      }
    }
  };

  const goNext = () => {
    if (youtubeRef.current && typeof youtubeRef.current.nextVideo === "function") {
      youtubeRef.current.nextVideo();
    } else if (videoRef.current) {
      const nextIndex = sourceIndex + 1;
      if (nextIndex < sources.length) {
        setSourceIndex(nextIndex);
      }
    }
  };

  const goPrev = () => {
    if (youtubeRef.current && typeof youtubeRef.current.previousVideo === "function") {
      youtubeRef.current.previousVideo();
    }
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
      case "archive":
        initArchive();
        break;
      case "hls":
      case "proxy":
        initProxy();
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

  const availableQualities = useMemo(() => {
    // Untuk HLS, kualitas dapat diatur melalui hls.levels
    if (hlsRef.current && hlsRef.current.levels) {
      return hlsRef.current.levels.map((l: any, i: number) => ({
        value: `level-${i}`,
        label: l.height ? `${l.height}p` : `Level ${i}`,
      }));
    }
    return [];
  }, [hlsRef.current]);

  const setPlaybackQuality = (q: string) => {
    setQuality(q);
    if (hlsRef.current && q.startsWith("level-")) {
      const levelIndex = parseInt(q.replace("level-", ""), 10);
      hlsRef.current.currentLevel = levelIndex;
    }
    setQualityMenuOpen(false);
  };

  const toggleCC = () => {
    setCCMenuOpen((o) => !o);
  };

  const selectSubtitle = (sub: SubtitleTrack | null) => {
    setActiveSubtitle(sub);
    setCCMenuOpen(false);
    if (videoRef.current) {
      const tracks = videoRef.current.textTracks;
      if (tracks) {
        for (let i = 0; i < tracks.length; i++) {
          tracks[i].mode = "disabled";
        }
        if (sub) {
          // Cari track yang cocok
          for (let i = 0; i < tracks.length; i++) {
            if (tracks[i].label === sub.label && (tracks[i] as any).language === sub.lang) {
              tracks[i].mode = "showing";
              break;
            }
          }
        }
      }
    }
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
              {sourceLabel(src.provider)} {idx + 1}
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

        {hasSource && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) {
                  if (videoRef.current.paused) {
                    void videoRef.current.play();
                  } else {
                    videoRef.current.pause();
                  }
                }
              }}
              disabled={phase === "loading" || phase === "unavailable" || phase === "error"}
              aria-label="Putar"
              className={controlButton}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) {
                  if (videoRef.current.paused) {
                    void videoRef.current.play();
                  } else {
                    videoRef.current.pause();
                  }
                }
              }}
              disabled={phase === "loading" || phase === "unavailable" || phase === "error"}
              aria-label="Jeda"
              className={controlButton}
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
            </button>
            {sourceType === "youtube" && hasNext && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={!hasNext}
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
            <div className="relative" onClick={(e) => e.stopPropagation()}>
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
                      key={q.value}
                      type="button"
                      onClick={() => setPlaybackQuality(q.value)}
                      className={`w-full text-left px-3 py-1.5 text-xs transition-colors hover:bg-[var(--yh-bg-muted)] ${
                        quality === q.value ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]" : "text-[var(--yh-text-secondary)]"
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={toggleCC}
                aria-label="Subtitle / Closed Caption"
                className={controlButton}
              >
                <span className="h-4 w-4 flex items-center justify-center bg-[var(--yh-border-surface)] rounded text-[10px] font-semibold" aria-hidden="true">
                  CC
                </span>
                {activeSubtitle ? (
                  <span className="ml-1 hidden sm:inline text-[10px] font-medium">
                    {activeSubtitle.label}
                  </span>
                ) : null}
              </button>
              {ccMenuOpen && activeSource?.subtitles && activeSource.subtitles.length > 0 && (
                <div className="absolute bottom-full left-0 mb-2 w-32 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] py-1 z-10">
                  <button
                    type="button"
                    onClick={() => selectSubtitle(null)}
                    className={`w-full text-left px-3 py-1.5 text-xs transition-colors hover:bg-[var(--yh-bg-muted)] ${
                      !activeSubtitle ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]" : "text-[var(--yh-text-secondary)]"
                    }`}
                  >
                    Matikan Subtitle
                  </button>
                  {activeSource.subtitles.map((sub) => (
                    <button
                      key={`${sub.lang}-${sub.label}`}
                      type="button"
                      onClick={() => selectSubtitle(sub)}
                      className={`w-full text-left px-3 py-1.5 text-xs transition-colors hover:bg-[var(--yh-bg-muted)] ${
                        activeSubtitle?.label === sub.label ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]" : "text-[var(--yh-text-secondary)]"
                      }`}
                    >
                      {sub.label}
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