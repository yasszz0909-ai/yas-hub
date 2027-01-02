"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Clapperboard } from "lucide-react";

/**
 * Notifikasi episode baru sepenuhnya lokal (localStorage), tanpa Supabase:
 * judul yang ditandai "Sedang ditonton" di AnimeHub dipantau jumlah episode
 * terverifikasinya. Jumlah saat pertama kali terlihat disimpan sebagai
 * patokan; bila bertambah, tampil sebagai episode baru sampai pengguna
 * menekan "Sudah ditonton".
 */

const TRACK_PREFIX = "animehub:track:";
const SEEN_KEY = "animehub:episode-seen";
const MAX_TITLES = 12;

interface AlertRow {
  slug: string;
  title: string;
  posterUrl: string | null;
  episodeCount: number;
  seen: number;
}

function readSeen(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [slug, value] of Object.entries(parsed)) {
      if (typeof value === "number" && Number.isFinite(value)) out[slug] = value;
    }
    return out;
  } catch {
    return {};
  }
}

function writeSeen(next: Record<string, number>) {
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(next));
  } catch {
    // penyimpanan penuh/privat: abaikan
  }
}

function watchingSlugs(): string[] {
  const slugs: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(TRACK_PREFIX)) continue;
      const parsed = JSON.parse(window.localStorage.getItem(key) ?? "{}") as {
        status?: string;
      };
      if (parsed.status === "watching") slugs.push(key.slice(TRACK_PREFIX.length));
    }
  } catch {
    return [];
  }
  return slugs.slice(0, MAX_TITLES);
}

interface DetailPayload {
  anime?: {
    title?: string | null;
    posterUrl?: string | null;
    verifiedEpisodeCount?: number | null;
    regularEpisodeCount?: number | null;
  };
}

export default function EpisodeAlerts() {
  const [rows, setRows] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const slugs = watchingSlugs();
    const seen = readSeen();
    const nextSeen = { ...seen };
    let baselineChanged = false;

    const fetched = await Promise.all(
      slugs.map(async (slug): Promise<AlertRow | null> => {
        try {
          const res = await fetch(`/api/animehub/detail/${encodeURIComponent(slug)}`, {
            cache: "no-store",
          });
          if (!res.ok) return null;
          const payload = (await res.json()) as DetailPayload;
          const anime = payload.anime;
          if (!anime) return null;
          const count = Math.max(
            anime.verifiedEpisodeCount ?? 0,
            anime.regularEpisodeCount ?? 0
          );
          const known = typeof seen[slug] === "number" ? seen[slug] : null;
          if (known === null) {
            nextSeen[slug] = count;
            baselineChanged = true;
          }
          return {
            slug,
            title: anime.title ?? slug,
            posterUrl: anime.posterUrl ?? null,
            episodeCount: count,
            seen: known ?? count,
          };
        } catch {
          return null;
        }
      })
    );

    if (baselineChanged) writeSeen(nextSeen);
    setRows(fetched.filter((row): row is AlertRow => row !== null));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const markSeen = (slug: string, count: number) => {
    const seen = readSeen();
    seen[slug] = count;
    writeSeen(seen);
    setRows((prev) => prev.map((row) => (row.slug === slug ? { ...row, seen: count } : row)));
  };

  if (loading) {
    return (
      <p className="text-sm text-[var(--yh-text-secondary)]">Memuat episode baru...</p>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-8 text-center text-sm text-[var(--yh-text-secondary)]">
        Belum ada judul yang sedang diikuti. Tandai judul sebagai{" "}
        <strong>Sedang ditonton</strong> di AnimeHub agar episode barunya muncul di sini.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => {
        const fresh = Math.max(0, row.episodeCount - row.seen);
        return (
          <div
            key={row.slug}
            className={`flex items-start justify-between gap-4 rounded-[var(--yh-radius-card)] border p-4 ${
              fresh > 0
                ? "border-[var(--yh-accent)]/40 bg-[var(--yh-accent-soft)]/50"
                : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
            }`}
          >
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
                <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                {fresh > 0 ? `${fresh} episode baru` : "Belum ada episode baru"}
              </p>
              <h2 className="truncate text-sm font-semibold text-[var(--yh-text-primary)]">
                {row.title}
              </h2>
              <p className="text-xs text-[var(--yh-text-secondary)]">
                {row.episodeCount} episode tersedia
              </p>
              <Link
                href={`/apps/anime-hub/watch/${row.slug}`}
                className="inline-block text-xs font-medium text-[var(--yh-accent-text)] hover:underline"
              >
                Tonton sekarang →
              </Link>
            </div>
            {fresh > 0 && (
              <button
                type="button"
                onClick={() => markSeen(row.slug, row.episodeCount)}
                className="shrink-0 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs text-[var(--yh-text-primary)]"
              >
                Sudah ditonton
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
