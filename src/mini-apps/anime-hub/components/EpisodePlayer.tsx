"use client";

import { useState } from "react";
import Link from "next/link";
import { Play, ShieldCheck, VideoOff } from "lucide-react";
import type { PlaybackResult } from "../types";

interface EpisodePlayerProps {
  playback: PlaybackResult | null;
  title: string;
}

/**
 * Pemutar episode dengan facade klik-untuk-putar:
 * thumbnail/tombol dulu, iframe baru dimuat setelah pengguna menekan Putar.
 */
export default function EpisodePlayer({ playback, title }: EpisodePlayerProps) {
  const [startedUrl, setStartedUrl] = useState<string | null>(null);

  if (!playback) return null;

  if (playback.type === "official" && playback.embedUrl) {
    const started = startedUrl === playback.embedUrl;
    return (
      <div className="space-y-2">
        <div className="relative aspect-video w-full overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-black shadow-[var(--yh-shadow-card)]">
          {started ? (
            <iframe
              src={playback.embedUrl}
              title={title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <button
              type="button"
              onClick={() => setStartedUrl(playback.embedUrl ?? null)}
              aria-label={`Putar ${title}`}
              className="group relative flex h-full w-full items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              {playback.videoId ? (
                <img
                  src={`https://i.ytimg.com/vi/${playback.videoId}/hqdefault.jpg`}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100"
                  loading="lazy"
                />
              ) : (
                <span className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-800 to-black" />
              )}
              <span className="relative z-10 inline-flex items-center gap-2 rounded-[var(--yh-radius-pill)] bg-black/80 px-5 py-3 text-sm font-semibold text-white transition-transform group-hover:scale-105">
                <Play className="h-5 w-5" aria-hidden="true" />
                Putar Episode {playback.episode}
              </span>
            </button>
          )}
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs text-[var(--yh-text-muted)]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Diputar dari kanal YouTube resmi.
        </p>
      </div>
    );
  }

  if (playback.type === "fallback" && playback.embedUrl) {
    const started = startedUrl === playback.embedUrl;
    return (
      <div className="space-y-2">
        <div className="relative aspect-video w-full overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-black shadow-[var(--yh-shadow-card)]">
          {started ? (
            <iframe
              src={playback.embedUrl}
              title={title}
              className="h-full w-full"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <button
              type="button"
              onClick={() => setStartedUrl(playback.embedUrl ?? null)}
              aria-label={`Putar ${title} dari Sumber Cadangan`}
              className="group relative flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              <span className="inline-flex items-center gap-2 rounded-[var(--yh-radius-pill)] bg-black/80 px-5 py-3 text-sm font-semibold text-white transition-transform group-hover:scale-105">
                <Play className="h-5 w-5" aria-hidden="true" />
                Putar Episode {playback.episode}
              </span>
            </button>
          )}
        </div>
        <p className="text-xs text-[var(--yh-text-muted)]">
          Episode ini diputar dari Sumber Cadangan (non-resmi). Halaman sumber dapat menampilkan
          iklan.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-10 text-center shadow-[var(--yh-shadow-card)]">
      <VideoOff className="h-8 w-8 text-[var(--yh-text-muted)]" aria-hidden="true" />
      <p className="text-sm text-[var(--yh-text-secondary)]">
        {playback.message || "Episode ini belum tersedia di YouTube resmi."}
      </p>
      <p className="text-xs text-[var(--yh-text-muted)]">
        Sumber Cadangan belum tersedia untuk episode ini.
      </p>
      <Link
        href={`/apps/anime-hub/${playback.malId}`}
        className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-3 py-1.5 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
      >
        <Play className="h-4 w-4" aria-hidden="true" />
        Kembali ke Detail Anime
      </Link>
    </div>
  );
}
