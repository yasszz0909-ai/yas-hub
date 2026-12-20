/**
 * Minimal YouTube IFrame Player API loader and types.
 * Loaded lazily ONLY when the Watch page mounts a player.
 * Docs: https://developers.google.com/youtube/iframe_api_reference
 */

export const YOUTUBE_IFRAME_API_URL = "https://www.youtube.com/iframe_api";

export const YOUTUBE_PLAYER_STATES = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
} as const;

export const YOUTUBE_ERROR_CODES: Record<number, string> = {
  2: "ID video tidak valid.",
  5: "Video tidak dapat diputar di HTML5 player.",
  100: "Video tidak ditemukan atau sudah dihapus.",
  101: "Pemilik video tidak mengizinkan pemutaran di situs lain (embed).",
  150: "Pemilik video tidak mengizinkan pemutaran di situs lain (embed).",
};

export type YouTubeErrorMessageKey = keyof typeof YOUTUBE_ERROR_CODES;

export interface YouTubePlayerLike {
  playVideo(): void;
  pauseVideo(): void;
  setVolume(volume: number): void;
  getVolume(): number;
  mute(): void;
  unMute(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlaylist(): string[] | null;
  getPlaylistIndex(): number;
  playVideoAt(index: number): void;
  nextVideo(): void;
  previousVideo(): void;
  destroy(): void;
  /** Kualitas yang tersedia (mis. ["small","medium","large","hd720","hd1080"]). */
  getAvailableQualityLevels?(): string[];
  /** Kualitas saat ini. */
  getPlaybackQuality?(): string;
  /** Atur rentang kualitas yang diinginkan. */
  setPlaybackQualityRange?(args: { min: string; max: string }): void;
}

export interface YouTubePlayerEvent {
  target: YouTubePlayerLike;
  data: number;
}

export interface YouTubePlayerOptions {
  width?: string;
  height?: string;
  videoId?: string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: YouTubePlayerEvent) => void;
    onStateChange?: (event: YouTubePlayerEvent) => void;
    onError?: (event: YouTubePlayerEvent) => void;
  };
}

export interface YouTubeApiNamespace {
  Player: new (element: HTMLElement | string, options: YouTubePlayerOptions) => YouTubePlayerLike;
  PlayerState: typeof YOUTUBE_PLAYER_STATES;
}

declare global {
  interface Window {
    YT?: YouTubeApiNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YouTubeApiNamespace> | null = null;

export function isYouTubeApiAvailable(): boolean {
  return typeof window !== "undefined" && Boolean(window.YT?.Player);
}

/** Loads the IFrame API once. Reuses an existing script tag and resolves existing window.YT. */
export function loadYouTubeIframeApi(): Promise<YouTubeApiNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("YouTube IFrame API hanya tersedia di browser."));
  }
  if (isYouTubeApiAvailable()) {
    return Promise.resolve(window.YT as YouTubeApiNamespace);
  }
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<YouTubeApiNamespace>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${YOUTUBE_IFRAME_API_URL}"]`
    );

    const timeout = window.setTimeout(() => {
      apiPromise = null;
      reject(new Error("Waktu memuat YouTube IFrame API habis."));
    }, 15000);

    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (typeof previousCallback === "function") {
        try {
          previousCallback();
        } catch {
          // Ignore errors from other listeners.
        }
      }
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        apiPromise = null;
        reject(new Error("YouTube IFrame API dimuat tetapi Player tidak tersedia."));
      }
    };

    const handleScriptError = () => {
      window.clearTimeout(timeout);
      apiPromise = null;
      reject(new Error("Gagal memuat skrip YouTube IFrame API."));
    };

    if (existingScript) {
      existingScript.addEventListener("error", handleScriptError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = YOUTUBE_IFRAME_API_URL;
    script.async = true;
    script.addEventListener("error", handleScriptError, { once: true });
    document.head.appendChild(script);
  });

  return apiPromise;
}

/** Resets the cached loader promise. Used by tests. */
export function resetYouTubeLoaderForTests(): void {
  apiPromise = null;
}

export function buildPlayerVars(hasPlaylist: boolean): Record<string, string | number> {
  return {
    rel: 0,
    modestbranding: 1,
    playsinline: 1,
    enablejsapi: 1,
    ...(hasPlaylist ? { listType: "playlist" } : {}),
  };
}

export function getYouTubeErrorMessage(code: number): string {
  return (
    YOUTUBE_ERROR_CODES[code] ??
    "Video tidak dapat diputar karena pembatasan dari YouTube."
  );
}
