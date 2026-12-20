"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, Calendar, Play, Sparkles } from "lucide-react";
import AnimeCard from "../components/AnimeCard";
import AnimeSkeleton from "../components/AnimeSkeleton";
import {
  fetchSeasonAnime,
  type AnimeListResult,
} from "../services/metadata-service";
import {
  getStreamingStatusForAnime,
} from "../catalog/playable-catalog";
import type { Anime } from "../types";

interface SeasonPageProps {
  onSelectAnime: (anime: Anime) => void;
  onBack: () => void;
}

const SEASONS: { value: "WINTER" | "SPRING" | "SUMMER" | "FALL"; label: string }[] = [
  { value: "WINTER", label: "Musim Dingin" },
  { value: "SPRING", label: "Musim Semi" },
  { value: "SUMMER", label: "Musim Panas" },
  { value: "FALL", label: "Musim Gugur" },
];

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_RANGE = Array.from({ length: 6 }, (_, i) => CURRENT_YEAR - i); // tahun ini + 5 tahun lalu

function SectionError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200"
    >
      <span className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        {message}
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-[var(--yh-radius-control)] border border-current px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
      >
        Coba Lagi
      </button>
    </div>
  );
}

export default function SeasonPage({ onSelectAnime, onBack }: SeasonPageProps) {
  const [year, setYear] = useState(CURRENT_YEAR);
  const [season, setSeason] = useState<"WINTER" | "SPRING" | "SUMMER" | "FALL">("WINTER");
  const [catalog, setCatalog] = useState<AnimeListResult | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const isLoading = status === "loading";
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const fetchSeason = useCallback(async (y: number, s: "WINTER" | "SPRING" | "SUMMER" | "FALL") => {
    setStatus("loading");
    try {
      const result = await fetchSeasonAnime(y, s, 1, 24);
      setCatalog(result);
      setStatus("ready");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data musim.");
      setStatus("error");
      setCatalog(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      void fetchSeason(year, season);
    });
    return () => {
      active = false;
    };
  }, [reloadToken, year, season, fetchSeason]);

  const retry = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  const items = catalog?.items ?? [];
  const hasNextPage = Boolean(catalog?.hasNextPage);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Jelajah
        </button>

        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--yh-text-secondary)]">Tahun</span>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-input)] px-2.5 py-1.5 text-xs text-[var(--yh-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
            >
              {YEAR_RANGE.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--yh-text-secondary)]">Musim</span>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value as "WINTER" | "SPRING" | "SUMMER" | "FALL")}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-input)] px-2.5 py-1.5 text-xs text-[var(--yh-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
            >
              {SEASONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={retry}
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--yh-bg-muted)]"
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <h2 className="text-lg font-semibold text-[var(--yh-text-primary)]">
        <Sparkles className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
        {SEASONS.find((s) => s.value === season)?.label} {year}
      </h2>

      {status === "loading" && (
        <section className="space-y-4">
          <div className="h-56 animate-pulse rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-muted)]/70 sm:h-72" />
          <AnimeSkeleton count={8} />
        </section>
      )}

      {status === "error" && (
        <SectionError message={error || "Gagal memuat data musim."} onRetry={retry} />
      )}

      {status === "ready" && items.length === 0 && (
        <div className="rounded-[var(--yh-radius-card)] border border-dashed border-[var(--yh-border-strong)] p-8 text-center">
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Belum ada anime yang dirilis pada {SEASONS.find((s) => s.value === season)?.label} {year}.
          </p>
        </div>
      )}

      {status === "ready" && items.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((anime) => (
              <AnimeCard
                key={`${anime.provider}:${anime.id}`}
                anime={anime}
                onSelect={onSelectAnime}
              />
            ))}
          </div>

          {hasNextPage && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setReloadToken((n) => n + 1);
                }}
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-5 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--yh-bg-muted)] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Muat Lebih Banyak
              </button>
            </div>
          )}
        </>
      )}

      <p className="text-xs text-[var(--yh-text-muted)]">
        Data jadwal rilis dari AniList GraphQL API. Anime dengan sumber streaming resmi
        ditandai badge di kartu.
      </p>
    </div>
  );
}