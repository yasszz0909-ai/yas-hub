"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import type { AnimeCatalogItem, HistoryEntry } from "../types";
import { fetchCatalog, fetchRecommendations, recordAnimeEvent } from "../api";
import { dayKeyFromDate, normalizeCatalogStatus, SCHEDULE_DAY_LABELS } from "../format";
import { clearHistory, getHistory, removeHistory } from "../bookmarks";
import { useAsyncResource } from "../useAsyncResource";
import AnimeHero from "./AnimeHero";
import AnimeHubNav from "./AnimeHubNav";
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
  const [recommendations, setRecommendations] = useState<AnimeCatalogItem[]>([]);

  useEffect(() => {
    let active = true;
    fetchRecommendations()
      .then((items) => {
        if (active) {
          setRecommendations(items);
          if (items.length > 0) {
            recordAnimeEvent("recommendation_impression", {
              metadata: { count: items.length },
            });
          }
        }
      })
      .catch(() => {
        // Rekomendasi bersifat tambahan; kegagalan tidak mengganggu beranda.
      });
    return () => {
      active = false;
    };
  }, []);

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
    <div className="space-y-7 sm:space-y-9">
      <AnimeHubNav />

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
          {recommendations.length > 0 && (
            <AnimeRail
              kicker="Dipilih untukmu"
              title="Rekomendasi"
              items={recommendations}
              href="/apps/anime-hub/pustaka"
            />
          )}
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

      {!loading && !error && items.length > 0 && (
        <Link
          href="/apps/anime-hub/jadwal"
          className="group flex items-center justify-between gap-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] sm:p-5"
        >
          <span className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="ah-section-kicker">
                {todayLabel ? `Hari ini · ${todayLabel}` : "Jadwal Mingguan"}
              </span>
              <span className="mt-0.5 block font-semibold text-[var(--yh-text-primary)]">
                Cek jam tayang anime pilihanmu
              </span>
            </span>
          </span>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-[var(--yh-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--yh-accent-text)]"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}
