"use client";

import { useState } from "react";
import Link from "next/link";
import { Play, ShieldCheck, VideoOff } from "lucide-react";
import type { PlaybackResult } from "../types";

interface EpisodePlayerProps {
  playback: PlaybackResult | null;
  title: string;
  onStart?: () => void;
}

/**
 * Pemutar episode dengan facade klik-untuk-putar:
 * thumbnail/tombol dulu, iframe baru dimuat setelah pengguna menekan Putar.
 */
export default function EpisodePlayer({
  playback,
  title,
  onStart,
}: EpisodePlayerProps) {
  const [startedUrl, setStartedUrl] = useState<string | null>(null);

  if (!playback) return null;

  if (playback.type === "official" && playback.embedUrl) {
    const started = startedUrl === playback.embedUrl;
    return (
      <div className="space-y-2">
        <div className="ah-player-shell">
          {started ? (
            <div className="aspect-video">
              <iframe
                src={playback.embedUrl}
                title={title}
                className="ah-player-frame"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onStart?.();
                setStartedUrl(playback.embedUrl ?? null);
              }}
              aria-label={`Putar ${title}`}
              className="ah-player-facade group"
            >
              <span className="ah-player-chip">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                YouTube Resmi
              </span>
              {playback.videoId ? (
                <img
                  src={`https://i.ytimg.com/vi/${playback.videoId}/hqdefault.jpg`}
                  alt=""
                  className="ah-player-thumb"
                  loading="lazy"
                />
              ) : null}
              <span className="ah-player-play">
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                Putar Episode {playback.episode}
              </span>
            </button>
          )}
        </div>
        <p className="ah-player-note">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Diputar dari kanal YouTube resmi.
        </p>
      </div>
    );
  }

  if (playback.type === "fallback" && playback.embedUrl) {
    const started = startedUrl === playback.embedUrl;
    return (
      <div className="space-y-2">
        <div className="ah-player-shell">
          {started ? (
            <div className="aspect-video">
              <iframe
                src={playback.embedUrl}
                title={title}
                className="ah-player-frame"
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onStart?.();
                setStartedUrl(playback.embedUrl ?? null);
              }}
              aria-label={`Putar ${title} dari Sumber Cadangan`}
              className="ah-player-facade group"
            >
              <span className="ah-player-chip">Sumber Cadangan</span>
              <span className="ah-player-play">
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                Putar Episode {playback.episode}
              </span>
            </button>
          )}
        </div>
        <p className="ah-player-note">
          Episode ini diputar dari Sumber Cadangan (non-resmi). Halaman sumber
          dapat menampilkan iklan.
        </p>
      </div>
    );
  }

  return (
    <div className="ah-panel flex flex-col items-center justify-center gap-3 p-10 text-center">
      <VideoOff
        className="h-8 w-8 text-[var(--yh-text-muted)]"
        aria-hidden="true"
      />
      <p className="text-sm text-[var(--yh-text-secondary)]">
        {playback.message || "Episode ini belum tersedia di YouTube resmi."}
      </p>
      <p className="text-xs text-[var(--yh-text-muted)]">
        Sumber Cadangan belum tersedia untuk episode ini.
      </p>
      <Link
        href={`/apps/anime-hub/${playback.malId}`}
        className="ah-btn ah-btn-secondary"
      >
        <Play className="h-4 w-4" aria-hidden="true" />
        Kembali ke Detail Anime
      </Link>
    </div>
  );
}
