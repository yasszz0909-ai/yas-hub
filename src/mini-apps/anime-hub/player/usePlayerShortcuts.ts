/**
 * Pintasan papan ketik, kecepatan putar, dan picture-in-picture untuk pemutar.
 *
 * Kecepatan disimpan di localStorage dengan kunci `anime-hub:player:v1` supaya
 * tetap sama setelah halaman dimuat ulang.
 */

import { useCallback, useEffect, useRef, useState } from "react";

export const PLAYER_SETTINGS_KEY = "anime-hub:player:v1";
export const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

interface PlayerSettings {
  rate: PlaybackRate;
  muted: boolean;
}

const DEFAULT_SETTINGS: PlayerSettings = { rate: 1, muted: false };

function isPlaybackRate(value: unknown): value is PlaybackRate {
  return typeof value === "number" && (PLAYBACK_RATES as readonly number[]).includes(value);
}

/** Baca setelan pemutar; aman saat localStorage tidak tersedia. */
export function readPlayerSettings(): PlayerSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(PLAYER_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PlayerSettings>;
    return {
      rate: isPlaybackRate(parsed.rate) ? parsed.rate : 1,
      muted: parsed.muted === true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function savePlayerSettings(settings: Partial<PlayerSettings>): void {
  if (typeof window === "undefined") return;
  try {
    const current = readPlayerSettings();
    window.localStorage.setItem(
      PLAYER_SETTINGS_KEY,
      JSON.stringify({ ...current, ...settings })
    );
  } catch {
    // Penyimpanan penuh atau diblokir: abaikan.
  }
}

interface UsePlayerShortcutsOptions {
  /** Elemen video aktif; null saat embed/YouTube (pintasan dimatikan). */
  getVideo: () => HTMLVideoElement | null;
  /** Nonaktifkan pintasan saat fokus di kolom teks. */
  enabled?: boolean;
}

export function usePlayerShortcuts({ getVideo, enabled = true }: UsePlayerShortcutsOptions) {
  const [rate, setRateState] = useState<PlaybackRate>(() => readPlayerSettings().rate);
  const getVideoRef = useRef(getVideo);

  useEffect(() => {
    getVideoRef.current = getVideo;
  }, [getVideo]);

  // Setelan tersimpan dipasang ke video yang aktif saat pertama kali dimuat.
  useEffect(() => {
    const saved = readPlayerSettings();
    const video = getVideoRef.current();
    if (!video) return;
    if (saved.rate !== video.playbackRate) video.playbackRate = saved.rate;
    video.muted = saved.muted;
  }, []);

  const setRate = useCallback((next: PlaybackRate) => {
    setRateState(next);
    const video = getVideoRef.current();
    if (video) video.playbackRate = next;
    savePlayerSettings({ rate: next });
  }, []);

  const toggleMute = useCallback(() => {
    const video = getVideoRef.current();
    if (!video) return;
    video.muted = !video.muted;
    savePlayerSettings({ muted: video.muted });
  }, []);

  const togglePip = useCallback(async (): Promise<boolean> => {
    const video = getVideoRef.current();
    if (!video || typeof document === "undefined") return false;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        return true;
      }
      if (typeof video.requestPictureInPicture !== "function") return false;
      await video.requestPictureInPicture();
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const video = getVideoRef.current();
      if (!video) return;

      switch (event.key) {
        case " ":
        case "k":
          event.preventDefault();
          if (video.paused) void video.play().catch(() => {});
          else video.pause();
          break;
        case "ArrowRight":
          event.preventDefault();
          video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10);
          break;
        case "ArrowLeft":
          event.preventDefault();
          video.currentTime = Math.max(0, video.currentTime - 10);
          break;
        case "f":
          event.preventDefault();
          if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
          else void video.parentElement?.requestFullscreen?.().catch(() => {});
          break;
        case "m":
          event.preventDefault();
          video.muted = !video.muted;
          savePlayerSettings({ muted: video.muted });
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);

  return { rate, setRate, toggleMute, togglePip };
}
