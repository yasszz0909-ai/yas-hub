"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Star } from "lucide-react";
import type { ScheduleDayName, ScheduleItem } from "../types";
import { fetchSchedule } from "../api";
import {
  dayKeyFromDate,
  formatBroadcastTime,
  SCHEDULE_DAY_LABELS,
} from "../format";
import { useAsyncResource } from "../useAsyncResource";
import AnimeHubNav from "./AnimeHubNav";
import ScheduleTabs from "./ScheduleTabs";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "./Feedback";

function ScheduleCard({ item }: { item: ScheduleItem }) {
  return (
    <li>
      <Link
        href={`/apps/anime-hub/${item.malId}`}
        className="ah-schedule-card"
      >
        <div className="ah-schedule-poster">
          {item.posterUrl ? (
            <img
              src={item.posterUrl}
              alt={item.title}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[var(--yh-text-muted)]">
              -
            </div>
          )}
        </div>

        <div className="ah-schedule-body">
          <h3 className="ah-schedule-title">{item.title}</h3>

          <p className="inline-flex items-center gap-1 text-xs text-[var(--yh-text-secondary)]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatBroadcastTime(item.broadcast)}
          </p>

          {item.genres.length > 0 && (
            <p className="line-clamp-1 text-xs text-[var(--yh-text-muted)]">
              {item.genres.slice(0, 2).join(" · ")}
            </p>
          )}

          {item.score ? (
            <p className="inline-flex items-center gap-1 text-xs text-[var(--yh-text-muted)]">
              <Star
                className="h-3 w-3 fill-current text-amber-500"
                aria-hidden="true"
              />
              {item.score.toFixed(1)}
            </p>
          ) : null}
        </div>
      </Link>
    </li>
  );
}

export default function ScheduleView() {
  const [selected, setSelected] = useState<ScheduleDayName | null>(null);
  const [today, setToday] = useState<ScheduleDayName | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const day = dayKeyFromDate();
      setToday(day);
      setSelected(day);
    });
    return () => {
      active = false;
    };
  }, []);

  const loadSchedule = useCallback(
    () => (selected ? fetchSchedule(selected) : null),
    [selected]
  );
  const { data, loading, error, reload } = useAsyncResource(
    loadSchedule,
    "Gagal memuat jadwal tayang. Coba lagi."
  );

  const items =
    selected && data
      ? data.find((entry) => entry.day === selected)?.anime ?? []
      : [];

  const handleSelect = (day: ScheduleDayName) => {
    if (day === selected) return;
    setSelected(day);
    reload();
  };

  return (
    <div className="space-y-6">
      <AnimeHubNav />

      <header>
        <span className="ah-section-kicker">Jadwal</span>
        <h2 className="ah-section-heading">Jadwal Mingguan</h2>
        <p className="ah-section-subtitle">
          Pilih hari untuk melihat anime yang tayang dan jam siarnya.
        </p>
      </header>

      <ScheduleTabs selected={selected} today={today} onSelect={handleSelect} />

      {(!selected || loading) && <LoadingBlock label="Memuat jadwal tayang..." />}

      {selected && !loading && error && (
        <ErrorBlock message={error} onRetry={reload} />
      )}

      {selected && !loading && !error && items.length === 0 && (
        <EmptyBlock
          message={`Belum ada jadwal tayang untuk hari ${SCHEDULE_DAY_LABELS[selected]}.`}
        />
      )}

      {selected && !loading && !error && items.length > 0 && (
        <>
          <div className="ah-result-summary">
            <p>
              {items.length} judul tayang di hari{" "}
              {SCHEDULE_DAY_LABELS[selected]}.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ScheduleCard key={item.malId} item={item} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
