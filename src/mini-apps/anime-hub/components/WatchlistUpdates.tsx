"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, Calendar, Check, Play } from "lucide-react";
import { useLibrary } from "../hooks/useLibrary";
import type { Anime, MetadataProvider } from "../types";

const BASELINE_KEY = "anime-hub:watchlist-baseline:v1";
const NOTIFICATIONS_KEY = "anime-hub:watchlist-notifications:v1";

interface WatchlistUpdateItem {
  animeId: number;
  provider: string;
  title: string;
  coverImage?: string;
  latestEpisode: number;
  nextEpisode?: number;
  nextEpisodeAt?: number;
  status?: string;
}

interface StoredNotification {
  id: string;
  animeId: number;
  provider: MetadataProvider;
  title: string;
  coverImage?: string;
  episode: number;
  createdAt: number;
  read: boolean;
}

function readBaseline(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(BASELINE_KEY) || "{}") as Record<string, unknown>;
    const result: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "number" && Number.isFinite(value)) result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

function writeBaseline(map: Record<string, number>): void {
  try {
    window.localStorage.setItem(BASELINE_KEY, JSON.stringify(map));
  } catch {
    // abaikan
  }
}

function readNotifications(): StoredNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(NOTIFICATIONS_KEY) || "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is StoredNotification =>
        Boolean(n && typeof n === "object" && typeof (n as StoredNotification).animeId === "number")
    );
  } catch {
    return [];
  }
}

function writeNotifications(list: StoredNotification[]): void {
  try {
    window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {
    // abaikan
  }
}

function formatAiring(unixSeconds: number): string {
  try {
    return new Date(unixSeconds * 1000).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

interface WatchlistUpdatesProps {
  onSelectAnime: (anime: Anime) => void;
}

export default function WatchlistUpdates({ onSelectAnime }: WatchlistUpdatesProps) {
  const lib = useLibrary();
  const [notifications, setNotifications] = useState<StoredNotification[]>([]);
  const [schedule, setSchedule] = useState<WatchlistUpdateItem[]>([]);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  const watchlist = lib.library.watchlist;
  const watchKey = watchlist
    .map((item) => `${item.provider}:${item.animeId}:${item.title}`)
    .sort()
    .join("|");

  useEffect(() => {
    setNotifications(readNotifications());
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    } else {
      setPermission("unsupported");
    }
  }, []);

  useEffect(() => {
    if (!watchKey) {
      setSchedule([]);
      return;
    }
    let cancelled = false;
    const baseline = readBaseline();
    const items = watchlist.slice(0, 50).map((item) => {
      const key = `${item.provider}:${item.animeId}`;
      const previous = baseline[key];
      return {
        animeId: item.animeId,
        provider: item.provider,
        title: item.title,
        coverImage: item.coverImage,
        knownLatest: typeof previous === "number" ? previous : undefined,
      };
    });

    fetch("/api/anime-hub/watchlist-updates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { items?: WatchlistUpdateItem[] } | null) => {
        if (cancelled || !payload || !Array.isArray(payload.items)) return;
        const nextBaseline = { ...readBaseline() };
        const nextNotifications = [...readNotifications()];
        let notificationsChanged = false;
        let baselineChanged = false;

        for (const update of payload.items) {
          const key = `${update.provider}:${update.animeId}`;
          const previous = nextBaseline[key];
          const latest = Math.max(0, Math.trunc(update.latestEpisode || 0));

          if (typeof previous !== "number") {
            // Pemeriksaan pertama: simpan sebagai patokan tanpa memicu notifikasi lama.
            nextBaseline[key] = latest;
            baselineChanged = true;
            continue;
          }
          if (latest > previous) {
            if (
              !nextNotifications.some(
                (n) =>
                  n.animeId === update.animeId &&
                  n.provider === update.provider &&
                  n.episode === latest
              )
            ) {
              const notif: StoredNotification = {
                id: `${update.provider}:${update.animeId}:${latest}`,
                animeId: update.animeId,
                provider: update.provider === "jikan" ? "jikan" : "anilist",
                title: update.title,
                coverImage: update.coverImage,
                episode: latest,
                createdAt: Date.now(),
                read: false,
              };
              nextNotifications.unshift(notif);
              notificationsChanged = true;

              if (
                typeof window !== "undefined" &&
                "Notification" in window &&
                Notification.permission === "granted"
              ) {
                try {
                  new Notification(`Episode baru: ${update.title}`, {
                    body: `Episode ${latest} sudah tersedia di AnimeHub.`,
                    icon: update.coverImage,
                  });
                } catch {
                  // abaikan
                }
              }
            }
            nextBaseline[key] = latest;
            baselineChanged = true;
          }
        }

        if (baselineChanged) writeBaseline(nextBaseline);
        if (notificationsChanged) {
          writeNotifications(nextNotifications);
          setNotifications(nextNotifications);
        }
        setSchedule(
          payload.items.filter(
            (item) =>
              typeof item.nextEpisode === "number" &&
              typeof item.nextEpisodeAt === "number" &&
              item.nextEpisodeAt * 1000 > Date.now()
          )
        );
      })
      .catch(() => {
        // Gagal memeriksa jadwal tidak perlu mengganggu halaman.
      });

    return () => {
      cancelled = true;
    };
    // watchlist dipakai di dalam effect; watchKey mewakili isinya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchKey]);

  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
    } catch {
      // abaikan
    }
  }, []);

  const markRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      writeNotifications(next);
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      writeNotifications(next);
      return next;
    });
  }, []);

  if (!lib.user || watchlist.length === 0) return null;

  const unread = notifications.filter((n) => !n.read).slice(0, 8);
  const upcoming = [...schedule]
    .sort((a, b) => (a.nextEpisodeAt ?? 0) - (b.nextEpisodeAt ?? 0))
    .slice(0, 3);

  if (unread.length === 0 && upcoming.length === 0 && permission !== "default") return null;

  return (
    <section
      aria-labelledby="watchlist-updates-heading"
      className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="watchlist-updates-heading"
          className="flex items-center gap-2 text-base font-semibold text-[var(--yh-text-primary)]"
        >
          <Bell className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
          Pemberitahuan Watchlist
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {permission === "default" && (
            <button
              type="button"
              onClick={() => void requestPermission()}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
            >
              Aktifkan notifikasi browser
            </button>
          )}
          {unread.length > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
            >
              Tandai semua dibaca
            </button>
          )}
        </div>
      </div>

      {unread.length > 0 && (
        <ul className="space-y-2">
          {unread.map((notif) => (
            <li
              key={notif.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/40 bg-[var(--yh-accent-soft)] px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--yh-text-primary)]">
                  {notif.title}
                </p>
                <p className="text-xs text-[var(--yh-text-secondary)]">
                  Episode {notif.episode} sudah tersedia.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    markRead(notif.id);
                    onSelectAnime({
                      id: notif.animeId,
                      provider: notif.provider,
                      title: notif.title,
                      synonyms: [],
                      coverImage: notif.coverImage,
                      genres: [],
                      status: "unknown",
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  Tonton
                </button>
                <button
                  type="button"
                  onClick={() => markRead(notif.id)}
                  aria-label={`Tandai notifikasi ${notif.title} sudah dibaca`}
                  className="inline-flex items-center justify-center rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-1.5 text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {upcoming.length > 0 && (
        <div className="space-y-1.5">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--yh-text-secondary)]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Jadwal rilis berikutnya
          </h3>
          <ul className="space-y-1 text-xs text-[var(--yh-text-secondary)]">
            {upcoming.map((item) => (
              <li key={`${item.provider}:${item.animeId}`} className="flex flex-wrap gap-x-2">
                <span className="font-medium text-[var(--yh-text-primary)]">{item.title}</span>
                <span>
                  Episode {item.nextEpisode}
                  {item.nextEpisodeAt ? ` · ${formatAiring(item.nextEpisodeAt)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
