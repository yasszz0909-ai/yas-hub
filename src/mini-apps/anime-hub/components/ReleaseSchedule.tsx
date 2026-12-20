"use client";

import { Bell, BellRing, Calendar } from "lucide-react";
import { useEffect, useState } from "react";
import type { Anime } from "../types";
import { fetchOngoingAnime } from "../services/metadata-service";
import { fetchAniListAiringInfo, type AniListAiringInfo } from "../providers/metadata/anilist";

interface ReleaseScheduleProps {
  onSelectAnime: (anime: Anime) => void;
}

interface ScheduleItem {
  anime: Anime;
  info: AniListAiringInfo;
}

const REMINDER_KEY = "anime-hub:release-reminders:v1";
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function loadReminders(): Set<number> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(REMINDER_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v) => typeof v === "number")) : new Set();
  } catch {
    return new Set();
  }
}

function saveReminders(set: Set<number>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REMINDER_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage errors.
  }
}

export default function ReleaseSchedule({ onSelectAnime }: ReleaseScheduleProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [reminders, setReminders] = useState<Set<number>>(new Set());

  useEffect(() => {
    setReminders(loadReminders());
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await fetchOngoingAnime(1, 36);
        const ids = result.items.map((anime) => anime.id);
        const infos = await fetchAniListAiringInfo(ids);
        const infoMap = new Map(infos.map((info) => [info.id, info]));
        const merged: ScheduleItem[] = result.items
          .map((anime) => {
            const info = infoMap.get(anime.id);
            return info ? { anime, info } : null;
          })
          .filter((entry): entry is ScheduleItem => Boolean(entry && entry.info.nextEpisodeAt));
        if (!active) return;
        setItems(merged);
        setStatus("ready");
      } catch {
        if (!active) return;
        setStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleReminder = (animeId: number) => {
    setReminders((prev) => {
      const next = new Set(prev);
      if (next.has(animeId)) {
        next.delete(animeId);
      } else {
        next.add(animeId);
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
          void Notification.requestPermission();
        }
      }
      saveReminders(next);
      return next;
    });
  };

  const grouped = DAY_ORDER.map((day) => ({
    day,
    name: DAY_NAMES[day],
    entries: items.filter((item) => {
      const date = new Date((item.info.nextEpisodeAt as number) * 1000);
      return date.getDay() === day;
    }),
  }));

  return (
    <section aria-labelledby="release-schedule-heading" className="space-y-3">
      <div className="flex items-center gap-2">
        <Calendar className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
        <h2 id="release-schedule-heading" className="text-lg font-semibold text-[var(--yh-text-primary)]">
          Jadwal Rilis Mingguan
        </h2>
      </div>
      {status === "loading" && (
        <div className="h-24 animate-pulse rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-muted)]/70" />
      )}
      {status === "error" && (
        <p className="text-sm text-[var(--yh-text-secondary)]">Gagal memuat jadwal rilis.</p>
      )}
      {status === "ready" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {grouped.map((group) => (
            <div
              key={group.day}
              className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-3"
            >
              <h3 className="mb-2 text-sm font-semibold text-[var(--yh-text-primary)]">{group.name}</h3>
              {group.entries.length === 0 ? (
                <p className="text-xs text-[var(--yh-text-muted)]">Tidak ada rilis.</p>
              ) : (
                <ul className="space-y-2">
                  {group.entries.map(({ anime, info }) => {
                    const time = new Date((info.nextEpisodeAt as number) * 1000).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    const reminded = reminders.has(anime.id);
                    return (
                      <li key={`${anime.provider}:${anime.id}`} className="space-y-1">
                        <button
                          type="button"
                          onClick={() => onSelectAnime(anime)}
                          className="block w-full text-left text-xs font-medium text-[var(--yh-text-primary)] hover:text-[var(--yh-accent-text)]"
                        >
                          {anime.title}
                        </button>
                        <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--yh-text-muted)]">
                          <span>
                            Ep {info.nextEpisode ?? "?"} · {time}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleReminder(anime.id)}
                            aria-pressed={reminded}
                            className="inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] px-1.5 py-0.5 hover:border-[var(--yh-accent)]"
                          >
                            {reminded ? (
                              <BellRing className="h-3 w-3 text-[var(--yh-accent-text)]" aria-hidden="true" />
                            ) : (
                              <Bell className="h-3 w-3" aria-hidden="true" />
                            )}
                            {reminded ? "Diingatkan" : "Ingatkan"}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}