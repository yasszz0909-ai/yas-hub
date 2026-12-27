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
import ScheduleTabs from "./ScheduleTabs";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "./Feedback";

function ScheduleCard({ item }: { item: ScheduleItem }) {
  return (
    <li>
      <Link
        href={`/apps/anime-hub/${item.malId}`}
        className="group flex gap-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-3 shadow-[var(--yh-shadow-card)] transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
      >
        <div className="h-24 w-16 shrink-0 overflow-hidden rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-secondary)]">
          {item.posterUrl ? (
            <img
              src={item.posterUrl}
              alt={item.title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[var(--yh-text-muted)]">
              -
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="line-clamp-2 text-sm font-semibold text-[var(--yh-text-primary)] group-hover:text-[var(--yh-accent-text)]">
            {item.title}
          </p>
          <p className="inline-flex items-center gap-1 text-xs text-[var(--yh-text-secondary)]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatBroadcastTime(item.broadcast)}
          </p>
          {item.genres.length > 0 && (
            <p className="line-clamp-1 text-xs text-[var(--yh-text-muted)]">
              {item.genres.slice(0, 3).join(", ")}
            </p>
          )}
          {item.score ? (
            <p className="inline-flex items-center gap-1 text-xs text-[var(--yh-text-muted)]">
              <Star className="h-3 w-3 fill-current text-amber-500" aria-hidden="true" />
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
    <div className="space-y-5">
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
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ScheduleCard key={item.malId} item={item} />
          ))}
        </ul>
      )}
    </div>
  );
}
