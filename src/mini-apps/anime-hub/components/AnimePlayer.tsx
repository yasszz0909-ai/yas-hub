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
import type { StreamCandidate } from "@/lib/anime-stream/types";
import {
  PLAYBACK_RATES,
  usePlayerShortcuts,
  type PlaybackRate,
} from "@/mini-apps/anime-hub/player/usePlayerShortcuts";
import { isSafeVideoUrl } from "@/lib/anime-stream/sources-config";
import type { StreamSource } from "@/mini-apps/anime-hub/types";
import {
  loadPreferredServer,
  pickPreferredSourceIndex,
  savePreferredServer,
} from "@/mini-apps/anime-hub/services/server-preference";
import {
  pickDefaultQualityIndex,
  readDefaultQuality,
} from "@/mini-apps/anime-hub/services/quality-preference";
import {
  YOUTUBE_PLAYER_STATES,
  buildPlayerVars,
  getYouTubeErrorMessage,
  loadYouTubeIframeApi,
  type YouTubePlayerEvent,
} from "@/mini-apps/anime-hub/providers/video/youtube-player";

const ArrowLeft = LucideIcons.ArrowLeft;
const Info = LucideIcons.Info;
const Play = LucideIcons.Play;
const SkipForward = LucideIcons.SkipForward;
const Timer = LucideIcons.Timer;
const Tv = LucideIcons.Tv;
const Loader2 = LucideIcons.Loader2;
const RotateCw = LucideIcons.RotateCw;
const AlertTriangle = LucideIcons.AlertTriangle;
const Download = LucideIcons.Download;
const Slash = LucideIcons.Slash;

export interface AnimePlayerProps {
  /** Judul anime (untuk pencarian di resolver) */
  title: string;
  /** Judul alternatif (english/synonyms) untuk pencarian sumber */
  titles?: string[];
  /** Sumber dari katalog terverifikasi (mis. Muse Indonesia) yang dicoba lebih dulu */
  catalogSources?: StreamSource[];
  /** Nomor episode (1-based) */
  episode: number;
  /** ID anime dari AniList (opsional, untuk pencarian lebih akurat) */
  animeId?: number;
  /** ID MyAnimeList (opsional) */
  malId?: number;
  /** Total episode dari metadata (opsional) */
  totalEpisodes?: number;
  /** Format dari metadata, mis. TV / MOVIE (opsional) */
  format?: string;
  /** Detik awal untuk resume tontonan */
  startSeconds?: number;
  /** Otomatis putar episode berikutnya saat selesai */
  autoPlayNext?: boolean;
  onProgress?: (positionSeconds: number, durationSeconds: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  onEpisodeChange?: (episode: number) => void;
  onEpisodesChange?: (episodes: number[]) => void;
  /** Dipanggil saat pengguna menekan tombol episode berikutnya setelah hitung mundur. */
  onNextEpisode?: (nextEpisode: number) => void;
  onPlaylistChange?: (videoIds: string[], index: number) => void;
  onMatchedTitle?: (title?: string, score?: number) => void;
}

export interface AnimePlayerHandle {
  playVideoAt: (index: number) => void;
  nextVideo: () => void;
  previousVideo: () => void;
  reload: () => void;
}

type PlayerPhase = "loading" | "ready" | "playing" | "paused" | "ended" | "unavailable" | "error";

type ActiveSourceType = "hls" | "mp4" | "youtube" | "archive" | "proxy" | "embed" | "none";

type PlayerSource = StreamCandidate & {
  provider?: string;
  status: "idle" | "loading" | "active" | "failed";
  playlistId?: string;
  videoId?: string;
  embedUrl?: string;
};

function toPlayerSource(source: StreamSource, index: number): PlayerSource {
  const base = {
    id: `catalog-${index}-${source.provider}`,
    provider: source.provider,
    label: source.label,
    isSubId: true,
    quality: source.maxQuality,
    hasAds: false,
    resolution: source.maxQuality ? Number(String(source.maxQuality).match(/(\d{3,4})/)?.[1]) : undefined,
    serverGroup: source.provider,
    subtitles: [],
    status: index === 0 ? ("loading" as const) : ("idle" as const),
  };
  if (source.provider === "youtube") {
    const yt = source as any;
    return {
      ...base,
      type: "youtube",
      url: source.sourceUrl ?? "",
      playlistId: yt.playlistId,
      videoId: yt.videoId,
    };
  }
  if (source.provider === "archive") {
    const ar = source as any;
    return {
      ...base,
      type: "archive",
      url: ar.videoUrl ?? ar.embedUrl ?? "",
      embedUrl: ar.embedUrl,
    };
  }
  const raw = source as any;
  const url = raw.videoUrl ?? raw.manifestUrl ?? "";
  return { ...base, type: url.includes(".m3u8") ? "hls" : "mp4", url };
}

const MAX_AUTO_NEXT_ATTEMPTS = 2;
const PROGRESS_INTERVAL_MS = 20000;
const FAILOVER_TIMEOUT_MS = 8000; // 8 detik failover per sumber
const LOAD_TIMEOUT_MS = 25000; // pindah server bila video tidak kunjung siap

const serverGroupOf = (source: PlayerSource): string =>
  source.serverGroup ?? source.provider ?? source.type;

/**
 * Muat Artplayer dari CDN (tidak perlu npm install).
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

/**
 * Muat YouTube IFrame API.
 */
async function loadYouTubeIframeApiInternal(): Promise<any> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("YouTube IFrame API hanya tersedia di browser."));
  }
  const w = window as any;
  if (w.YT?.Player) {
    return Promise.resolve(w.YT);
  }
  return new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="https://www.youtube.com/iframe_api"]`
    );
    const timeout = window.setTimeout(() => reject(new Error("Waktu memuat YouTube IFrame API habis.")), 15000);

    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (typeof previousCallback === "function") {
        try {
          previousCallback();
        } catch {
          // Ignore
        }
      }
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YouTube IFrame API dimuat tetapi Player tidak tersedia."));
      }
    };

    const handleScriptError = () => {
      window.clearTimeout(timeout);
      reject(new Error("Gagal memuat skrip YouTube IFrame API."));
    };

    if (existingScript) {
      existingScript.addEventListener("error", handleScriptError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.addEventListener("error", handleScriptError, { once: true });
    document.head.appendChild(script);
  });
}

const AnimePlayer = forwardRef<AnimePlayerHandle, AnimePlayerProps>(function AnimePlayer(
  {
    title,
    titles,
    catalogSources,
    episode,
    animeId,
    malId,
    totalEpisodes,
    format,
    startSeconds,
    autoPlayNext = true,
    onProgress,
    onPlayingChange,
    onEpisodeChange,
    onEpisodesChange,
    onNextEpisode,
    onPlaylistChange,
    onMatchedTitle,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const artplayerRef = useRef<any | null>(null);
  const hlsRef = useRef<any | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const youtubeRef = useRef<any | null>(null);

  const [sources, setSources] = useState<PlayerSource[]>([]);
  const [currentSourceIndex, setCurrentSourceIndex] = useState(0);
  const [phase, setPhase] = useState<PlayerPhase>("loading");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [hasNext, setHasNext] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(0);
  const [fetchStatus, setFetchStatus] = useState<"idle" | "searching" | "ready" | "failed">("idle");
  const [matchedTitle, setMatchedTitle] = useState<string | undefined>();
  const [matchScore, setMatchScore] = useState<number | undefined>();
  const [showEmbedSources, setShowEmbedSources] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [reportState, setReportState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const countdownTimerRef = useRef<number | null>(null);
  const failoverTimerRef = useRef<number | null>(null);
  const initTokenRef = useRef(0);
  const progressTimerRef = useRef<number | null>(null);
  const autoNextAttemptsRef = useRef(0);

  const callbacksRef = useRef({
    onProgress,
    onPlayingChange,
    onEpisodeChange,
    onEpisodesChange,
    onPlaylistChange,
    onMatchedTitle,
  });
  callbacksRef.current = {
    onProgress,
    onPlayingChange,
    onEpisodeChange,
    onEpisodesChange,
    onPlaylistChange,
    onMatchedTitle,
  };

  const activeSource = sources[currentSourceIndex];
  const sourceType: ActiveSourceType = activeSource?.type ?? "none";
  const hasSource = Boolean(activeSource);

  // Pintasan papan ketik, kecepatan putar, dan PiP untuk video langsung.
  // Embed dan YouTube memakai kontrol pemutarnya sendiri.
  const shortcuts = usePlayerShortcuts({
    getVideo: () => videoRef.current,
    enabled: sourceType !== "embed" && sourceType !== "youtube",
  });

  useEffect(() => {
    const video = videoRef.current;
    if (video && video.playbackRate !== shortcuts.rate) {
      video.playbackRate = shortcuts.rate;
    }
  }, [shortcuts.rate, activeSource?.url]);
  const activeSourceRef = useRef<PlayerSource | undefined>(activeSource);
  activeSourceRef.current = activeSource;
  const currentSourceIndexRef = useRef(currentSourceIndex);
  currentSourceIndexRef.current = currentSourceIndex;
  const sourcesLengthRef = useRef(sources.length);
  sourcesLengthRef.current = sources.length;
  const titleKey = animeId ? `id:${animeId}` : `title:${title.trim().toLowerCase()}`;
  const titleKeyRef = useRef(titleKey);
  titleKeyRef.current = titleKey;
  const rememberServerRef = useRef<() => void>(() => {});
  const autoPlayNextRef = useRef(autoPlayNext);
  autoPlayNextRef.current = autoPlayNext;
  const hasNextRef = useRef(hasNext);
  hasNextRef.current = hasNext;
  const startSecondsRef = useRef(startSeconds);
  startSecondsRef.current = startSeconds;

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

  const failoverToNext = useCallback(() => {
    stopAllTimers();
    const activeIndex = currentSourceIndexRef.current;
    const total = sourcesLengthRef.current;
    const nextIndex = activeIndex + 1;
    if (nextIndex < total) {
      setErrorMessage("Server tidak merespons, mencoba server berikutnya…");
      setSources((prev) =>
        prev.map((s, i) => (i === activeIndex ? { ...s, status: "failed" as const } : s))
      );
      setCurrentSourceIndex(nextIndex);
      setSources((prev) =>
        prev.map((s, i) => (i === nextIndex ? { ...s, status: "loading" as const } : s))
      );
    } else {
      setPhase("unavailable");
      setErrorMessage("Semua server telah dicoba. Tidak ada server yang dapat diputar. Coba lagi beberapa saat atau pilih judul lain.");
      // Log error pemutar terstruktur untuk panel admin.
      void fetch("/api/anime-hub/player-errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "all_sources_failed",
          source: activeSourceRef.current?.label ?? "unknown",
          episode,
          animeTitle: title,
        }),
        keepalive: true,
      }).catch(() => {});
    }
  }, [stopAllTimers, episode, title]);

  const startFailoverTimer = useCallback(() => {
    stopAllTimers();
    failoverTimerRef.current = window.setTimeout(() => {
      failoverToNext();
    }, FAILOVER_TIMEOUT_MS);
  }, [failoverToNext, stopAllTimers]);

  const rememberActiveServer = useCallback(() => {
    const src = activeSourceRef.current;
    if (!src) return;
    savePreferredServer(titleKeyRef.current, {
      index: currentSourceIndexRef.current,
      provider: src.provider ?? src.type,
      quality: src.quality,
      resolution: src.resolution,
    });
  }, []);
  rememberServerRef.current = rememberActiveServer;

  const startProgressTimer = useCallback(() => {
    stopAllTimers();
    progressTimerRef.current = window.setInterval(() => {
      if (videoRef.current) {
        try {
          const position = videoRef.current.currentTime;
          const duration = videoRef.current.duration;
          if (Number.isFinite(position) && position >= 0) {
            callbacksRef.current.onProgress?.(position, Number.isFinite(duration) ? duration : 0);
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
    if (!isSafeVideoUrl(src)) {
      setPhase("error");
      setErrorMessage("URL video tidak valid atau tidak aman.");
      startFailoverTimer();
      return;
    }
    const token = ++initTokenRef.current;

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
    const subs = activeSourceRef.current?.subtitles?.filter((s) => s.url && s.url.trim() !== "") ?? [];
    subs.forEach((sub) => {
      const track = document.createElement("track");
      track.kind = "subtitles";
      track.label = sub.label;
      track.srclang = sub.lang;
      track.src = sub.url;
      track.default = true;
      video.appendChild(track);
    });

    if (contentType === "hls") {
      loadHlsJs().then((Hls) => {
        if (!Hls.isSupported()) {
          // Fallback ke pemutar HTML5 native bila HLS.js tidak didukung.
          video.src = src;
          video.addEventListener("error", () => {
            setPhase("error");
            setErrorMessage("Pemutar HTML5 tidak dapat memuat video.");
            startFailoverTimer();
          });
          setPhase("loading");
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
          if (initTokenRef.current !== token) return;
          setPhase("ready");
          rememberServerRef.current?.();
          startProgressTimer();
          stopAllTimers();
        });

        hls.on(Hls.Events.ERROR, (event: string, data: any) => {
          if (initTokenRef.current !== token) return;
          if (data.fatal) {
            setPhase("unavailable");
            setErrorMessage("Koneksi jaringan HLS gagal.");
            startFailoverTimer();
          }
        });

        video.addEventListener("loadedmetadata", () => {
          if (initTokenRef.current !== token) return;
          setPhase("ready");
          rememberServerRef.current?.();
          startProgressTimer();
          stopAllTimers();
        });
        video.addEventListener("loadeddata", () => {
          stopAllTimers();
        });
        video.addEventListener("canplay", () => {
          if (initTokenRef.current !== token) return;
          setPhase("ready");
          rememberServerRef.current?.();
          startProgressTimer();
          stopAllTimers();
        });

        video.addEventListener("ended", () => {
          setPhase("ended");
          callbacksRef.current.onPlayingChange?.(false);
          stopAllTimers();
          if (autoPlayNextRef.current && hasNextRef.current) {
            startAutoPlayNextCountdown();
          }
        });

        video.addEventListener("play", () => {
          setPhase("playing");
          rememberServerRef.current?.();
          callbacksRef.current.onPlayingChange?.(true);
          startProgressTimer();
        });

        video.addEventListener("pause", () => {
          setPhase("paused");
          callbacksRef.current.onPlayingChange?.(false);
          stopAllTimers();
        });

        video.addEventListener("error", () => {
          if (initTokenRef.current !== token) return;
          setPhase("error");
          setErrorMessage("Video tidak dapat dimuat.");
          startFailoverTimer();
        });
      }).catch(() => {
        // Fallback pemutar HTML5 native bila pustaka HLS gagal dimuat.
        try {
          video.src = src;
          video.addEventListener("loadedmetadata", () => {
            setPhase("ready");
            rememberServerRef.current?.();
            startProgressTimer();
            stopAllTimers();
          });
          video.addEventListener("error", () => {
            setPhase("error");
            setErrorMessage("Pemutar gagal dimuat. Mencoba server lain…");
            startFailoverTimer();
          });
        } catch {
          setPhase("error");
          setErrorMessage("Gagal memuat pemutar.");
          startFailoverTimer();
        }
      });
    } else {
      video.src = src;
      video.addEventListener("loadedmetadata", () => {
        if (initTokenRef.current !== token) return;
        setPhase("ready");
        rememberServerRef.current?.();
        startProgressTimer();
        stopAllTimers();
      });
      video.addEventListener("loadeddata", () => {
        stopAllTimers();
      });
      video.addEventListener("canplay", () => {
        if (initTokenRef.current !== token) return;
        setPhase("ready");
        rememberServerRef.current?.();
        startProgressTimer();
        stopAllTimers();
      });
      video.addEventListener("ended", () => {
        setPhase("ended");
        callbacksRef.current.onPlayingChange?.(false);
        stopAllTimers();
        if (autoPlayNextRef.current && hasNextRef.current) {
          startAutoPlayNextCountdown();
        }
      });
      video.addEventListener("play", () => {
        setPhase("playing");
        rememberServerRef.current?.();
        callbacksRef.current.onPlayingChange?.(true);
        startProgressTimer();
      });
      video.addEventListener("pause", () => {
        setPhase("paused");
        callbacksRef.current.onPlayingChange?.(false);
        stopAllTimers();
      });
      video.addEventListener("error", () => {
        if (initTokenRef.current !== token) return;
        setPhase("error");
        setErrorMessage("Video tidak dapat dimuat.");
        startFailoverTimer();
      });
    }
  }, [startProgressTimer, stopAllTimers, startAutoPlayNextCountdown, startFailoverTimer]);

  const initYouTube = useCallback(async () => {
    const src = activeSourceRef.current as any;
    const validPlaylist = src?.playlistId ? src.playlistId : undefined;
    const validVideo = src?.videoId ? src.videoId : undefined;
    if (!validPlaylist && !validVideo) {
      setPhase("unavailable");
      setErrorMessage("Server tidak valid.");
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
      const YT = await loadYouTubeIframeApiInternal();
      const player = new YT.Player(mount, {
        width: "100%",
        height: "100%",
        ...(validVideo ? { videoId: validVideo } : {}),
        playerVars: {
          ...buildPlayerVars(Boolean(validPlaylist)),
          ...(validPlaylist ? { list: validPlaylist } : {}),
          origin: window.location.origin,
          ...(startSecondsRef.current && startSecondsRef.current > 5 ? { start: Math.floor(startSecondsRef.current) } : {}),
        },
        events: {
          onReady: (event: any) => {
            youtubeRef.current = event.target;
            setPhase("ready");
            rememberServerRef.current?.();
            stopAllTimers();
            try {
              const ids: string[] = event.target.getPlaylist?.() ?? [];
              const index = event.target.getPlaylistIndex?.() ?? 0;
              if (ids.length > 0) {
                setHasNext(ids.length > 1);
                callbacksRef.current.onPlaylistChange?.(ids, index);
              }
            } catch {
              // ignore
            }
          },
          onStateChange: (event: any) => {
            const state = event.data;
            if (state === YOUTUBE_PLAYER_STATES.PLAYING) {
              setPhase("playing");
              setErrorMessage("");
              callbacksRef.current.onPlayingChange?.(true);
              startProgressTimer();
              try {
                const ids: string[] = event.target.getPlaylist?.() ?? [];
                const index = event.target.getPlaylistIndex?.() ?? 0;
                if (ids.length > 0) callbacksRef.current.onPlaylistChange?.(ids, index);
              } catch {
                // ignore
              }
            } else if (state === YOUTUBE_PLAYER_STATES.PAUSED) {
              setPhase("paused");
              callbacksRef.current.onPlayingChange?.(false);
              stopAllTimers();
            } else if (state === YOUTUBE_PLAYER_STATES.ENDED) {
              setPhase("ended");
              callbacksRef.current.onPlayingChange?.(false);
              stopAllTimers();
              if (autoPlayNextRef.current && hasNextRef.current) {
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
  }, [startProgressTimer, stopAllTimers, startAutoPlayNextCountdown, startFailoverTimer]);

  const initArchive = useCallback(() => {
    const src = activeSourceRef.current as any;
    const embedUrl = src?.embedUrl;
    const videoUrl = src?.videoUrl;
    if (!embedUrl && !videoUrl) {
      setPhase("unavailable");
      setErrorMessage("Server tidak valid.");
      return;
    }

    setPhase("loading");
    setErrorMessage("");
    if (!containerRef.current) return;

    const mount = document.createElement("div");
    mount.className = "h-full w-full";
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(mount);

    if (videoUrl) {
      initVideoElement(videoUrl, "mp4");
    } else {
      const iframe = document.createElement("iframe");
      iframe.className = "h-full w-full";
      iframe.src = embedUrl;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      iframe.loading = "lazy";
      // Blokir pop-up/iklan yang tidak diinginkan dari lapisan iframe.
      iframe.setAttribute(
        "sandbox",
        "allow-scripts allow-same-origin allow-presentation allow-forms"
      );
      iframe.setAttribute("referrerpolicy", "origin");
      mount.appendChild(iframe);
      setPhase("ready");
      stopAllTimers();
    }
  }, [initVideoElement, stopAllTimers]);

  const initProxy = useCallback(() => {
    const src = activeSourceRef.current as any;
    const videoUrl = src?.url;
    const contentType = src?.type ?? "hls";
    if (!videoUrl) {
      setPhase("unavailable");
      setErrorMessage("URL proxy video tidak tersedia.");
      return;
    }
    initVideoElement(videoUrl, contentType);
  }, [initVideoElement]);

  const initEmbed = useCallback(() => {
    const src = activeSourceRef.current as any;
    const embedUrl = src?.url || src?.embedUrl;
    if (!embedUrl) {
      setPhase("unavailable");
      setErrorMessage("URL embed video tidak tersedia.");
      return;
    }
    if (!isSafeVideoUrl(embedUrl)) {
      setPhase("error");
      setErrorMessage("URL embed tidak valid atau tidak aman.");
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
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    iframe.loading = "lazy";
    iframe.setAttribute("referrerpolicy", "origin");
    // Tanpa allow-popups: iklan/pop-up tidak dapat membuka jendela baru.
    iframe.setAttribute(
      "sandbox",
      "allow-scripts allow-same-origin allow-presentation allow-forms"
    );
    mount.appendChild(iframe);
    setPhase("ready");
    stopAllTimers();
  }, [stopAllTimers]);

  // Fetch sources dari API saat title/episode berubah
  const titlesKey = (titles ?? []).join("|");
  const catalogSourcesRef = useRef<StreamSource[] | undefined>(catalogSources);
  catalogSourcesRef.current = catalogSources;
  const catalogKey = useMemo(
    () =>
      (catalogSources ?? [])
        .map((s) => {
          const raw = s as any;
          return `${s.provider}:${raw.playlistId ?? raw.videoId ?? raw.videoUrl ?? raw.identifier ?? s.label}`;
        })
        .join("|"),
    [catalogSources]
  );

  useEffect(() => {
    let cancelled = false;
    const catalog = (catalogSourcesRef.current ?? []).map(toPlayerSource);
    const defaultQuality = readDefaultQuality();
    const chooseIndex = (list: PlayerSource[]) => {
      const preferred = pickPreferredSourceIndex(titleKey, list);
      if (preferred > 0 || loadPreferredServer(titleKey)) return preferred;
      return pickDefaultQualityIndex(defaultQuality, list);
    };
    setFetchStatus("searching");
    setPhase("loading");
    setErrorMessage("");
    setMatchedTitle(undefined);
    setMatchScore(undefined);
    setSources(catalog);
    setCurrentSourceIndex(chooseIndex(catalog));

    const fetchSources = async () => {
      try {
        const params = new URLSearchParams({ title, episode: String(episode) });
        if (malId) params.set("malId", String(malId));
        if (animeId) params.set("animeId", String(animeId));
        if (totalEpisodes && totalEpisodes > 0) params.set("episodes", String(totalEpisodes));
        if (format) params.set("format", format);
        for (const alt of titlesKey ? titlesKey.split("|") : []) {
          if (alt && alt !== title) params.append("alt", alt);
        }
        const res = await fetch(`/api/anime/stream?${params}`, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        const scraped: PlayerSource[] = (Array.isArray(data.sources) ? data.sources : []).map(
          (s: StreamCandidate, i: number) => ({
            ...s,
            provider: (s as any).provider ?? s.type,
            hasAds: (s as any).hasAds ?? s.type === "embed",
            resolution: (s as any).resolution,
            serverGroup: (s as any).serverGroup ?? (s as any).provider ?? s.type,
            status: catalog.length === 0 && i === 0 ? ("loading" as const) : ("idle" as const),
          })
        );
        if (Array.isArray(data.episodes) && data.episodes.length > 0) {
          callbacksRef.current.onEpisodesChange?.(data.episodes);
        }
        if (typeof data.matchedTitle === "string") {
          setMatchedTitle(data.matchedTitle);
          callbacksRef.current.onMatchedTitle?.(data.matchedTitle, typeof data.matchScore === "number" ? data.matchScore : undefined);
        }
        if (typeof data.matchScore === "number") {
          setMatchScore(data.matchScore);
        }
        const merged = [...catalog, ...scraped];
        if (merged.length > 0) {
          const preferredIndex = chooseIndex(merged);
          setSources(merged);
          setFetchStatus("ready");
          setCurrentSourceIndex(preferredIndex);
        } else {
          setFetchStatus("failed");
          setPhase("unavailable");
          setErrorMessage("Tidak ada server yang tersedia untuk episode ini. Coba lagi nanti atau pilih judul lain.");
        }
      } catch (err) {
        if (cancelled) return;
        if (catalog.length > 0) {
          setFetchStatus("ready");
          return;
        }
        setFetchStatus("failed");
        setPhase("unavailable");
        setErrorMessage(err instanceof Error ? err.message : "Gagal memuat server.");
      }
    };

    void fetchSources();

    return () => {
      cancelled = true;
    };
  }, [title, titleKey, episode, malId, animeId, totalEpisodes, format, titlesKey, catalogKey, retryToken]);

  // Initialize player when source changes
  const activeSourceKey = activeSource
    ? `${currentSourceIndex}:${sourceType}:${activeSource.id}:${activeSource.playlistId ?? ""}:${activeSource.url}`
    : "";
  useEffect(() => {
    if (!activeSourceKey) return;

    destroyPlayer();
    setPhase("loading");
    setErrorMessage("");

    switch (sourceType) {
      case "youtube":
        void initYouTube();
        break;
      case "archive":
        initArchive();
        break;
      case "embed":
        initEmbed();
        break;
      case "hls":
      case "mp4":
      case "proxy":
        initProxy();
        break;
      default:
        setPhase("unavailable");
        setErrorMessage("Server tidak dikenal.");
        break;
    }

    // Bila server aktif tidak kunjung siap, pindah otomatis ke server berikutnya.
    if (
      (sourceType === "hls" || sourceType === "mp4" || sourceType === "proxy") &&
      sourcesLengthRef.current > 1
    ) {
      if (failoverTimerRef.current !== null) window.clearTimeout(failoverTimerRef.current);
      failoverTimerRef.current = window.setTimeout(() => {
        failoverToNext();
      }, LOAD_TIMEOUT_MS);
    }
  }, [activeSourceKey, sourceType, initYouTube, initArchive, initProxy, initEmbed, destroyPlayer, failoverToNext]);

  useEffect(() => {
    return () => {
      stopAllTimers();
      callbacksRef.current.onPlayingChange?.(false);
      destroyPlayer();
    };
  }, [stopAllTimers, destroyPlayer]);

  const switchSource = useCallback(
    (index: number) => {
      if (index < 0 || index >= sources.length) return;
      setCurrentSourceIndex(index);
    },
    [sources.length]
  );

  const switchServerAndQuality = useCallback(
    (serverGroup: string, quality?: string) => {
      const match = sources.find(
        (s) => s.serverGroup === serverGroup && (!quality || s.quality === quality)
      );
      if (match) {
        const idx = sources.indexOf(match);
        if (idx >= 0) setCurrentSourceIndex(idx);
      }
    },
    [sources]
  );

  const playVideoAt = useCallback((index: number) => {
    // Untuk YouTube playlist
    if (youtubeRef.current && typeof youtubeRef.current.playVideoAt === "function") {
      youtubeRef.current.playVideoAt(index);
    }
  }, []);

  const nextVideo = useCallback(() => {
    if (youtubeRef.current && typeof youtubeRef.current.nextVideo === "function") {
      youtubeRef.current.nextVideo();
    } else if (videoRef.current) {
      const nextIndex = currentSourceIndex + 1;
      if (nextIndex < sources.length) {
        setCurrentSourceIndex(nextIndex);
      }
    }
  }, [currentSourceIndex, sources.length]);

  const previousVideo = useCallback(() => {
    if (youtubeRef.current && typeof youtubeRef.current.previousVideo === "function") {
      youtubeRef.current.previousVideo();
    }
  }, []);

  const goNext = () => {
    if (youtubeRef.current && typeof youtubeRef.current.nextVideo === "function") {
      youtubeRef.current.nextVideo();
    } else if (videoRef.current) {
      const nextIndex = currentSourceIndex + 1;
      if (nextIndex < sources.length) {
        setCurrentSourceIndex(nextIndex);
      }
    }
  };

  const goPrev = () => {
    if (youtubeRef.current && typeof youtubeRef.current.previousVideo === "function") {
      youtubeRef.current.previousVideo();
    }
  };

  const reportWrongPlay = async () => {
    if (reportState === "sending") return;
    setReportState("sending");
    try {
      const res = await fetch("/api/anime-hub/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: activeSourceRef.current?.type ?? "unknown",
          sourceLabel: activeSourceRef.current?.label ?? "unknown",
          episode,
          animeId,
          reason: `Salah putar: diminta "${title}", diputar "${matchedTitle ?? "tidak diketahui"}"`,
        }),
      });
      setReportState(res.ok ? "sent" : "failed");
    } catch {
      setReportState("failed");
    }
  };

  const reload = () => {
    // Saat tidak ada sumber atau pemutaran gagal total, muat ulang daftar sumber
    // dari API (bukan hanya menginisialisasi ulang sumber yang sudah gagal).
    if (sources.length === 0 || fetchStatus === "failed" || phase === "unavailable" || phase === "error") {
      setRetryToken((token) => token + 1);
      return;
    }
    switch (sourceType) {
      case "youtube":
        void initYouTube();
        break;
      case "archive":
        initArchive();
        break;
      case "embed":
        initEmbed();
        break;
      case "hls":
      case "mp4":
      case "proxy":
        initProxy();
        break;
      default:
        break;
    }
  };

  useImperativeHandle(
    ref,
    () => ({ playVideoAt, nextVideo, previousVideo, reload }),
    [playVideoAt, nextVideo, previousVideo, reload]
  );

  // Urutan server mengikuti urutan prioritas dari resolver: Server 1 = terbaik.
  const serverGroups = useMemo(
    () => Array.from(new Set(sources.map(serverGroupOf).filter(Boolean))),
    [sources]
  );
  const activeServerGroup = activeSource ? serverGroupOf(activeSource) : "";
  const visibleSources = useMemo(
    () =>
      showEmbedSources || !sources.some((s) => !s.hasAds)
        ? sources
        : sources.filter((s) => !s.hasAds),
    [showEmbedSources, sources]
  );
  const qualityOptions = useMemo(
    () =>
      Array.from(
        new Set(
          visibleSources
            .filter((s) => serverGroupOf(s) === activeServerGroup)
            .map((s) => s.quality)
            .filter((q): q is string => Boolean(q))
        )
      ),
    [visibleSources, activeServerGroup]
  );
  const showServerSelect = serverGroups.length > 1;
  const showQualitySelect = qualityOptions.length > 1;

  const isUnavailable =
    phase === "unavailable" || phase === "error" || (!hasSource && fetchStatus === "failed");

  const statusLabel: Record<PlayerPhase, string> = {
    loading: "Memuat pemutar…",
    ready: "Pemutar siap",
    playing: "Sedang diputar",
    paused: "Dijeda",
    ended: "Selesai",
    unavailable: "Streaming tidak tersedia",
    error: "Gagal memuat pemutar",
  };

  return (
    <div className="space-y-3">
      {/* Pemilih server & resolusi: nama sumber tidak ditampilkan, hanya Server N. */}
      {fetchStatus === "ready" && (showServerSelect || showQualitySelect) && (
        <div className="flex flex-wrap items-center gap-3">
          {showServerSelect && (
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--yh-text-secondary)]">
              Server:
              <select
                value={activeServerGroup}
                onChange={(e) => {
                  const group = e.target.value;
                  const first = sources.find((s) => serverGroupOf(s) === group);
                  if (first) {
                    const idx = sources.indexOf(first);
                    if (idx >= 0) setCurrentSourceIndex(idx);
                  }
                }}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-2 py-1 text-xs text-[var(--yh-text-primary)]"
              >
                {serverGroups.map((group, index) => (
                  <option key={group} value={group}>
                    {`Server ${index + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}

          {showQualitySelect && (
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--yh-text-secondary)]">
              Resolusi:
              <select
                value={activeSource?.quality ?? ""}
                onChange={(e) => {
                  const quality = e.target.value;
                  const match = sources.find(
                    (s) => serverGroupOf(s) === activeServerGroup && s.quality === quality
                  );
                  if (match) {
                    const idx = sources.indexOf(match);
                    if (idx >= 0) setCurrentSourceIndex(idx);
                  }
                }}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-2 py-1 text-xs text-[var(--yh-text-primary)]"
              >
                {qualityOptions.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>
          )}

          {sources.some((s) => s.hasAds) && sources.some((s) => !s.hasAds) && (
            <button
              type="button"
              onClick={() => setShowEmbedSources((v) => !v)}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs text-[var(--yh-text-secondary)]"
            >
              {showEmbedSources ? "Sembunyikan embed" : "Tampilkan embed"}
            </button>
          )}
        </div>
      )}



      <div
        ref={wrapperRef}
        className="relative aspect-video w-full overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-black"
      >
        <div ref={containerRef} className="absolute inset-0 h-full w-full" />

        {!isUnavailable && hasSource && activeSource?.quality && (
          <span className="pointer-events-none absolute right-2 top-2 z-20 rounded-[var(--yh-radius-pill)] bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
            {activeSource.quality}
          </span>
        )}

        {!isUnavailable && (fetchStatus === "searching" || (hasSource && phase === "loading")) && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/60 text-slate-100"
          >
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
            <span className="text-xs">
              {fetchStatus === "searching" ? "Mencari server terbaik…" : statusLabel.loading}
            </span>
          </div>
        )}

        {isUnavailable && (
          <div
            role="alert"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-slate-900 to-black px-6 py-4 text-center text-slate-200"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10" aria-hidden="true">
              <AlertTriangle className="h-5 w-5 text-amber-300" />
            </span>
            <p className="text-sm font-semibold sm:text-base">
              {phase === "error" ? "Gagal Memuat Pemutar" : "Streaming Tidak Tersedia"}
            </p>
            <p className="max-w-md text-xs leading-relaxed text-slate-400">
              {errorMessage ||
                "Belum ada server streaming yang bisa diputar untuk judul atau episode ini. Tekan “Coba Lagi” untuk mencoba ulang, atau pilih judul lain."}
            </p>
            <button
              type="button"
              onClick={reload}
              className="mt-1 inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba Lagi
            </button>
          </div>
        )}
      </div>

      {!isUnavailable && hasSource && (
        <p
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center gap-2 text-xs text-[var(--yh-text-secondary)]"
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              phase === "playing" ? "bg-emerald-500" : "bg-[var(--yh-text-muted)]"
            }`}
            aria-hidden="true"
          />
          {statusLabel[phase]}
          <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2 py-0.5 font-medium">
            {activeSource?.hasAds ? "Mungkin ada iklan" : "Tanpa iklan"}
          </span>
          {activeSource?.quality && (
            <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2 py-0.5 font-medium">
              {activeSource.quality}
            </span>
          )}
          <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2 py-0.5 font-medium">
            {activeSource?.type === "embed" ? "Embed" : "Langsung"}
          </span>
        </p>
      )}

      {!isUnavailable && hasSource && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--yh-text-secondary)]">
          {sourceType !== "embed" && sourceType !== "youtube" && (
            <label className="flex items-center gap-1.5">
              Kecepatan:
              <select
                value={shortcuts.rate}
                onChange={(e) => shortcuts.setRate(Number(e.target.value) as PlaybackRate)}
                aria-label="Kecepatan putar"
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-2 py-1 text-xs text-[var(--yh-text-primary)]"
              >
                {PLAYBACK_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}x
                  </option>
                ))}
              </select>
            </label>
          )}
          {sourceType !== "embed" && sourceType !== "youtube" && (
            <button
              type="button"
              onClick={() => void shortcuts.togglePip()}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-medium text-[var(--yh-text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
            >
              Mode gambar kecil
            </button>
          )}
          <button
            type="button"
            onClick={() => void reportWrongPlay()}
            disabled={reportState === "sending" || reportState === "sent"}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs font-medium text-[var(--yh-text-secondary)] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
          >
            {reportState === "sent"
              ? "Laporan terkirim"
              : reportState === "sending"
                ? "Mengirim laporan…"
                : "Laporkan salah putar"}
          </button>
          {reportState === "failed" && (
            <span className="text-amber-700 dark:text-amber-300">Laporan gagal dikirim.</span>
          )}
        </div>
      )}

      {!isUnavailable && hasSource && matchedTitle && (
        <p className="text-xs text-[var(--yh-text-muted)]">
          Judul yang ditemukan di sumber: <span className="font-medium">{matchedTitle}</span>
          {typeof matchScore === "number" ? ` (kecocokan ${Math.round(matchScore * 100)}%)` : ""}.
          Bila tidak sesuai, tekan &ldquo;Laporkan salah putar&rdquo;.
        </p>
      )}

      {phase === "ended" && hasNext && onNextEpisode && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNextEpisode(episode + 1)}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--yh-btn-primary-fg)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            Putar Episode Berikutnya
          </button>
          {countdownSeconds > 0 && (
            <span className="text-xs text-[var(--yh-text-muted)]" role="status">
              Otomatis dalam {countdownSeconds} detik
            </span>
          )}
        </div>
      )}

      {!isUnavailable && hasSource && errorMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--yh-radius-control)] border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <p className="text-xs text-[var(--yh-text-muted)]">
Pemutaran langsung (MP4/HLS) diprioritaskan; embed mungkin menampilkan iklan.
      </p>
    </div>
  );
});

export default AnimePlayer;