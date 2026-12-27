"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Library } from "lucide-react";
import type { HistoryEntry } from "../types";
import { fetchCatalog } from "../api";
import { dayKeyFromDate, normalizeCatalogStatus, SCHEDULE_DAY_LABELS } from "../format";
import { clearHistory, getHistory, removeHistory } from "../bookmarks";
import { useAsyncResource } from "../useAsyncResource";
import AnimeHero from "./AnimeHero";
import AnimeRail from "./AnimeRail";
import ContinueRail from "./ContinueRail";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "./Feedback";

const loadHomeCatalog = () => fetchCatalog({ limit: 24 });

export default function HomeView() {
  const { data, loading, error, reload } = useAsyncResource(
    loadHomeCatalog,
    "Gagal memuat data anime. Coba lagi beberapa saat."
  );
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setHistory(getHistory());
      setTodayLabel(SCHEDULE_DAY_LABELS[dayKeyFromDate()]);
    });
    return () => {
      active = false;
    };
  }, []);

  const items = data ?? [];
  const featured = items[0];
  const airing = items.filter(
    (item) => normalizeCatalogStatus(item.status) === "airing"
  );
  const completed = items.filter(
    (item) => normalizeCatalogStatus(item.status) === "completed"
  );
  const other = items.filter((item) => {
    const kind = normalizeCatalogStatus(item.status);
    return kind !== "airing" && kind !== "completed";
  });

  const handleRemoveHistory = (malId: number) => {
    setHistory(removeHistory(malId));
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/apps/anime-hub/katalog"
          className="flex items-start gap-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <Library className="mt-0.5 h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
          <span>
            <span className="block font-semibold text-[var(--yh-text-primary)]">
              Katalog Anime
            </span>
            <span className="block text-sm text-[var(--yh-text-secondary)]">
              Cari dan filter anime dari katalog.
            </span>
          </span>
        </Link>
        <Link
          href="/apps/anime-hub/jadwal"
          className="flex items-start gap-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <CalendarDays className="mt-0.5 h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
          <span>
            <span className="block font-semibold text-[var(--yh-text-primary)]">
              Jadwal Tayang
            </span>
            <span className="block text-sm text-[var(--yh-text-secondary)]">
              {todayLabel
                ? `Jadwal anime untuk hari ini (${todayLabel}).`
                : "Jadwal anime per hari."}
            </span>
          </span>
        </Link>
      </div>

      {history.length > 0 && (
        <ContinueRail
          entries={history}
          onRemove={handleRemoveHistory}
          onClear={handleClearHistory}
        />
      )}

      {loading && <LoadingBlock label="Memuat katalog anime..." />}
      {!loading && error && <ErrorBlock message={error} onRetry={reload} />}

      {!loading && !error && items.length === 0 && (
        <EmptyBlock message="Belum ada anime di katalog. Coba lagi nanti." />
      )}

      {!loading && !error && featured && (
        <>
          <AnimeHero item={featured} />
          {airing.length > 0 && (
            <AnimeRail
              title="Sedang Tayang"
              items={airing}
              href="/apps/anime-hub/katalog?status=airing"
            />
          )}
          {completed.length > 0 && (
            <AnimeRail
              title="Selesai"
              items={completed}
              href="/apps/anime-hub/katalog?status=completed"
            />
          )}
          {airing.length === 0 && completed.length === 0 && (
            <AnimeRail
              title="Katalog Pilihan"
              items={items}
              href="/apps/anime-hub/katalog"
            />
          )}
          {other.length > 0 && airing.length + completed.length > 0 && (
            <AnimeRail title="Lainnya" items={other} href="/apps/anime-hub/katalog" />
          )}
        </>
      )}
    </div>
  );
}
