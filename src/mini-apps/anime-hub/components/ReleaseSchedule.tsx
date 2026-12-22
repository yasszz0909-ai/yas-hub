"use client";

import { Bell, BellRing, Calendar, Tv } from "lucide-react";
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
  const [reminders, setReminders] = useState<Set<number>>(loadReminders);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await fetchOngoingAnime(1, 36);
        // Jadwal tayang berasal dari jadwal AniList; provider lain hanya metadata.
        const anilistItems = result.items.filter((anime) => anime.provider === "anilist");
        const ids = anilistItems.map((anime) => anime.id);
        const infos = await fetchAniListAiringInfo(ids);
        const infoMap = new Map(infos.map((info) => [info.id, info]));
        const merged: ScheduleItem[] = anilistItems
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
        <div className="flex gap-3 overflow-x-auto pb-2">
          {items
            .slice()
            .sort((a, b) => (a.info.nextEpisodeAt as number) - (b.info.nextEpisodeAt as number))
            .map(({ anime, info }) => {
              const date = new Date((info.nextEpisodeAt as number) * 1000);
              const dayName = DAY_NAMES[date.getDay()];
              const time = date.toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              });
              const reminded = reminders.has(anime.id);
              return (
                <div
                  key={`${anime.provider}:${anime.id}`}
                  className="min-w-[220px] overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectAnime(anime)}
                    aria-label={`Lihat ${anime.title}`}
                    className="block w-full focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
                  >
                    {anime.coverImage ? (
                      <img
                        src={anime.coverImage}
                        alt={`Poster ${anime.title}`}
                        loading="lazy"
                        className="h-36 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-36 w-full items-center justify-center bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]">
                        <Tv className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                  </button>
                  <div className="p-3">
                    <p className="mb-1 text-[10px] font-semibold uppercase text-[var(--yh-text-muted)]">
                      {dayName} · {time}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectAnime(anime)}
                      className="block w-full text-left text-sm font-medium text-[var(--yh-text-primary)] hover:text-[var(--yh-accent-text)]"
                    >
                      {anime.title}
                    </button>
                    <p className="mt-1 text-xs text-[var(--yh-text-muted)]">
                      Ep {info.nextEpisode ?? "?"}
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleReminder(anime.id)}
                      aria-pressed={reminded}
                      className="mt-2 inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] px-2 py-0.5 text-[10px] hover:border-[var(--yh-accent)]"
                    >
                      {reminded ? (
                        <BellRing className="h-3 w-3 text-[var(--yh-accent-text)]" aria-hidden="true" />
                      ) : (
                        <Bell className="h-3 w-3" aria-hidden="true" />
                      )}
                      {reminded ? "Diingatkan" : "Ingatkan"}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </section>
  );
}