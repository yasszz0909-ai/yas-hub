"use client";

import Image from "next/image";
import Link from "next/link";
import LiveBackdrop from "@/components/backgrounds/LiveBackdrop";
import { useInView } from "@/components/useInView";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, ViewTransition, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  ArrowLeft,
  Bell,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Film,
  Flag,
  Heart,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Search,
  Sparkles,
  Trash2,
  Tv2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import {
  isAnimeFavorite,
  readAnimeFavorites,
  removeAnimeFavorite,
  toggleAnimeFavorite,
} from "@/lib/animehub/favorites";

import {
  useAnimeDetail,
  useCatalogPage,
  useCatalogSearch,
  type AnimeDetail as AnimeDetailData,
  type CatalogItem,
  type CatalogSort,
  type CatalogTab,
  type Episode,
  type EpisodeStream,
} from "@/lib/animehub/use-turso-catalog";

const TABS: { value: CatalogTab; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "PLAYABLE", label: "Siap Ditonton" },
  { value: "COMING_SOON", label: "Segera Tayang" },
];

const PAGE_SIZE = 50;
const LIST_STATE_KEY = "animehub:list-state";

const TYPE_OPTIONS: string[] = ["TV", "Movie", "BD", "ONA", "OVA", "Special", "Music", "TV Special", "PV"];

const GENRE_OPTIONS: string[] = [
  "Action",
  "Fantasy",
  "Comedy",
  "Shounen",
  "School",
  "Romance",
  "Adventure",
  "Drama",
  "Supernatural",
  "Sci-Fi",
  "Seinen",
  "Super Power",
  "Isekai",
  "Mystery",
  "Slice of Life",
  "Historical",
  "Harem",
  "Sports",
  "Ecchi",
  "Magic",
  "Psychological",
  "Reincarnation",
  "Military",
  "Martial Arts",
  "Shoujo",
];

function currentYear(): number {
  return new Date().getFullYear();
}

const SEASON_OPTIONS: { value: string; label: string }[] = [
  { value: "WINTER", label: "Musim Dingin (Jan–Mar)" },
  { value: "SPRING", label: "Musim Semi (Apr–Jun)" },
  { value: "SUMMER", label: "Musim Panas (Jul–Sep)" },
  { value: "FALL", label: "Musim Gugur (Okt–Des)" },
];

function seasonLabel(value: string | null | undefined): string {
  return SEASON_OPTIONS.find((item) => item.value === value)?.label ?? value ?? "";
}

const YEAR_OPTIONS: number[] = Array.from(
  { length: 9 },
  (_, index) => currentYear() - index,
);

function parseYearParam(value: string | null): number | null {
  if (!value) return null;
  if (value === "all") return null;
  const year = Number.parseInt(value, 10);
  return Number.isFinite(year) && year > 1900 ? year : currentYear();
}

function sourceStatusLabel(status: CatalogItem["sourceStatus"]): string {
  if (status === "ONGOING") return "Ongoing";
  if (status === "COMPLETED") return "Tamat";
  return "Segera Tayang";
}

function publicationLabel(status: CatalogItem["publicationStatus"]): string {
  if (status === "PLAYABLE") return "Siap ditonton";
  if (status === "COMING_SOON") return "Segera tayang";
  return "Belum tersedia";
}

const releaseDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Tanggal rilis dari firstAiredAt (epoch milidetik; detik juga ditoleransi). */
function releaseDateLabel(anime: CatalogItem): string | null {
  const raw = anime.firstAiredAt;
  if (!raw || !Number.isFinite(raw)) return null;
  const ms = raw < 1_000_000_000_000 ? raw * 1000 : raw;
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return null;
  return releaseDateFormatter.format(date);
}

/**
 * Label rilis untuk Segera Tayang: tanggal penuh bila tersedia, kalau tidak
 * (AniList hanya tahu tahun) tampilkan tahunnya supaya tidak pernah kosong.
 */
function releaseWindowLabel(anime: CatalogItem): string | null {
  const exact = releaseDateLabel(anime);
  if (exact) return exact;
  const year = anime.year;
  return year && Number.isFinite(year) ? `Tahun ${year}` : null;
}

function needsMoreEpisodes(anime: CatalogItem): boolean {
  const total = anime.totalEpisodes ?? 0;
  return (
    total > 0 &&
    anime.verifiedEpisodeCount != null &&
    anime.verifiedEpisodeCount < total
  );
}

function coverageLabel(anime: CatalogItem): string {
  const total = anime.totalEpisodes ?? 0;
  const verified = anime.verifiedEpisodeCount;
  if (verified != null && total > 0) {
    return `${verified}/${total} ep`;
  }
  if (total > 0) return `${total} ep`;
  if (verified != null) {
    return `${verified} ep`;
  }
  return "Tayang";
}

function episodeLabel(episode: Episode): string {
  if (episode.isSpecial) {
    return episode.title || `Special ${episode.number ?? ""}`.trim();
  }
  return episode.number ? `Episode ${episode.number}` : episode.title || "Episode";
}

function Poster({
  src,
  alt,
  sizes,
  priority = false,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--yh-accent-soft)] via-[var(--yh-bg-muted)] to-[var(--yh-bg-primary)]">
        <Film className="h-10 w-10 text-[var(--yh-text-muted)]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized
      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      onError={() => setFailed(true)}
    />
  );
}

const YOUTUBE_EMBED_BASE = ["https:", "", "www.youtube.com", "embed"].join("/");

function trailerEmbedUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") {
      return `${YOUTUBE_EMBED_BASE}/${parsed.pathname.replace(/^\//, "")}`;
    }
    if (parsed.hostname.endsWith("youtube.com") || parsed.hostname.endsWith("youtube-nocookie.com")) {
      const id = parsed.searchParams.get("v");
      if (id) return `${YOUTUBE_EMBED_BASE}/${id}`;
      if (parsed.pathname.startsWith("/embed/")) return url;
    }
    return url;
  } catch {
    return url;
  }
}

interface ScheduleApiDay {
  day: number;
  label: string;
  items: CatalogItem[];
}

interface ScheduleApi {
  today: number;
  days: ScheduleApiDay[];
}

const DAY_SHORT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const REMINDER_KEY = "animehub:reminders";
const SENT_NOTIFY_KEY = "animehub:reminders:sent";

const WIB_OFFSET_MS = 7 * 3600 * 1000;

/** Tanggal (angka) untuk hari ke-`day` pada minggu berjalan, menurut WIB. */
function wibDateNumber(day: number, today: number, nowMs: number): number {
  const offset = (day - today + 7) % 7;
  const wib = new Date(nowMs + WIB_OFFSET_MS + offset * 86400 * 1000);
  return wib.getUTCDate();
}

/** Indeks hari WIB: 0=Senin .. 6=Minggu. */
function wibDayIndex(nowMs: number): number {
  return (new Date(nowMs + WIB_OFFSET_MS).getUTCDay() + 6) % 7;
}

/** Detik sejak 00:00 menurut WIB (UTC+7), apa pun zona waktu pengguna. */
function wibNowSeconds(nowMs: number): number {
  const wib = new Date(nowMs + WIB_OFFSET_MS);
  return wib.getUTCHours() * 3600 + wib.getUTCMinutes() * 60 + wib.getUTCSeconds();
}

/** Jam WIB "HH:MM:SS". */
function wibClock(nowMs: number): string {
  const wib = new Date(nowMs + WIB_OFFSET_MS);
  return [wib.getUTCHours(), wib.getUTCMinutes(), wib.getUTCSeconds()]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function airingSeconds(time: string | null | undefined): number | null {
  if (!time) return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) return null;
  return Number(match[1]) * 3600 + Number(match[2]) * 60;
}

type AirState = "live" | "soon" | "done" | "coming" | null;

function airStateOf(anime: CatalogItem, isToday: boolean, nowSeconds: number): AirState {
  if (anime.publicationStatus === "COMING_SOON") return "coming";
  const at = airingSeconds(anime.airingTime);
  if (at === null || !isToday) return null;
  if (nowSeconds >= at && nowSeconds - at <= 90 * 60) return "live";
  if (at > nowSeconds && at - nowSeconds <= 60 * 60) return "soon";
  if (at <= nowSeconds) return "done";
  return null;
}

function ScheduleView({
  onSelect,
  initialDay,
  onDayChange,
}: {
  onSelect: (slug: string) => void;
  initialDay?: number | null;
  onDayChange?: (day: number) => void;
}) {
  const [data, setData] = useState<ScheduleApi | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(
    initialDay != null && initialDay >= 0 && initialDay <= 6 ? initialDay : null,
  );
  const [tick, setTick] = useState(() => Date.now());
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
  const [remindersOn, setRemindersOn] = useState(false);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      setRemindersOn(window.localStorage.getItem(REMINDER_KEY) === "1");
    } catch {
      // localStorage tidak tersedia
    }
  }, []);

  const toggleReminders = async () => {
    if (remindersOn) {
      setRemindersOn(false);
      setReminderNotice(null);
      try {
        window.localStorage.setItem(REMINDER_KEY, "0");
      } catch {
        // abaikan
      }
      return;
    }
    if (typeof Notification === "undefined") {
      setReminderNotice("Browser ini tidak mendukung notifikasi.");
      return;
    }
    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission().catch(() => "denied");
    }
    if (permission !== "granted") {
      setReminderNotice("Izin notifikasi ditolak. Aktifkan dari pengaturan browser.");
      return;
    }
    setRemindersOn(true);
    setReminderNotice(null);
    try {
      window.localStorage.setItem(REMINDER_KEY, "1");
    } catch {
      // abaikan
    }
  };

  useEffect(() => {
    if (!remindersOn || !data) return;
    const check = () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const nowLocal = Date.now() + clockOffsetMs;
      const nowSeconds = wibNowSeconds(nowLocal);
      const today = wibDayIndex(nowLocal);
      const items = data.days.find((entry) => entry.day === today)?.items ?? [];
      let sent: string[] = [];
      try {
        sent = JSON.parse(window.localStorage.getItem(SENT_NOTIFY_KEY) ?? "[]") as string[];
      } catch {
        sent = [];
      }
      const stamp = new Date(nowLocal).toISOString().slice(0, 10);
      for (const item of items) {
        const at = airingSeconds(item.airingTime);
        if (at === null) continue;
        const diff = at - nowSeconds;
        if (diff <= 0 || diff > 600) continue;
        const key = `${item.slug}:${stamp}:${at}`;
        if (sent.includes(key)) continue;
        try {
          new Notification(`${item.title} tayang 10 menit lagi`, {
            body: `${item.airingTime} WIB · buka AnimeHub`,
            tag: key,
          });
        } catch {
          // notifikasi gagal
        }
        sent.push(key);
      }
      try {
        window.localStorage.setItem(SENT_NOTIFY_KEY, JSON.stringify(sent.slice(-50)));
      } catch {
        // abaikan
      }
    };
    check();
    const timer = window.setInterval(check, 30000);
    return () => window.clearInterval(timer);
  }, [remindersOn, data, clockOffsetMs]);

  useEffect(() => {
    let alive = true;
    let serverOffsetMs = 0;
    fetch("/api/animehub/schedule")
      .then((response) => {
        // Header Date dikirim server/CDN saat respons dilayani → jadikan acuan jam WIB.
        const serverNow = Date.parse(response.headers.get("date") ?? "");
        if (Number.isFinite(serverNow)) {
          serverOffsetMs = serverNow - Date.now();
          if (alive) setClockOffsetMs(serverOffsetMs);
        }
        return response.ok ? response.json() : Promise.reject(new Error("gagal"));
      })
      .then((payload: ScheduleApi) => {
        if (!alive) return;
        setData(payload);
        setSelectedDay((prev) => (prev == null ? wibDayIndex(Date.now() + serverOffsetMs) : prev));
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Detak 1 detik selama halaman terbuka supaya pergantian hari WIB ikut terbaca.
  useEffect(() => {
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nowMs = tick + clockOffsetMs;
  const todayIdx = wibDayIndex(nowMs);
  const day = data?.days.find((item) => item.day === selectedDay) ?? data?.days[0];
  const isToday = Boolean(day && day.day === todayIdx);

  // Indikator hari aktif meluncur mengikuti tombol yang dipilih.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip || !data) return;
    const measure = () => {
      const active = strip.querySelector<HTMLButtonElement>('[data-active="true"]');
      if (!active) return;
      setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (observer) observer.observe(strip);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [data, selectedDay]);

  const chooseDay = useCallback(
    (next: number) => {
      setSelectedDay(next);
      onDayChange?.(next);
    },
    [onDayChange],
  );

  const onStripKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const current = selectedDay ?? todayIdx;
      const next = (current + (event.key === "ArrowRight" ? 1 : 6)) % 7;
      chooseDay(next);
      const buttons = stripRef.current?.querySelectorAll<HTMLButtonElement>("[role=tab]");
      buttons?.[next]?.focus();
    },
    [chooseDay, selectedDay, todayIdx],
  );

  if (failed) {
    return <StatePanel title="Gagal memuat jadwal rilis" message="Coba muat ulang halaman." />;
  }
  if (!data) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Memuat jadwal">
        <div className="h-16 w-full yh-shimmer rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]" />
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="h-[88px] w-full yh-shimmer rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
          />
        ))}
      </div>
    );
  }

  const nowOfDay = wibNowSeconds(nowMs);

  return (
    <div className="space-y-4">
      <div
        ref={stripRef}
        role="tablist"
        aria-label="Hari jadwal rilis"
        onKeyDown={onStripKeyDown}
        className="relative grid grid-cols-7 gap-1 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-1.5"
      >
        {indicator ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1.5 bottom-1.5 rounded-xl border border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] transition-[transform,width] duration-300 ease-[cubic-bezier(.16,1,.3,1)]"
            style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
          />
        ) : null}
        {data.days.map((item) => {
          const active = selectedDay === item.day;
          return (
            <button
              key={item.day}
              type="button"
              role="tab"
              aria-selected={active}
              data-active={active ? "true" : "false"}
              onClick={() => chooseDay(item.day)}
              className={`relative z-10 flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[11px] font-semibold transition-colors ${
                active
                  ? "text-[var(--yh-accent-text)]"
                  : "text-[var(--yh-text-secondary)] hover:text-[var(--yh-text-primary)]"
              }`}
            >
              <span className="text-[10px] uppercase tracking-wide opacity-80">{DAY_SHORT[item.day]}</span>
              <span className="text-sm font-bold tabular-nums">{wibDateNumber(item.day, todayIdx, nowMs)}</span>
              <span className="flex items-center gap-1 text-[10px] font-medium opacity-70 tabular-nums">
                {item.items.length}
                {item.day === todayIdx ? (
                  <span aria-label="hari ini" className="yh-dot-live inline-block h-1.5 w-1.5 rounded-full bg-[var(--yh-accent)]" />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-end justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--yh-text-primary)]">
          <CalendarDays className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
          {day?.label ?? "Hari ini"}
          <span className="yh-pop text-xs font-medium text-[var(--yh-text-muted)]">
            {day?.items.length ?? 0} judul
          </span>
        </h2>
        {!isToday && data ? (
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--yh-text-muted)]">
              {wibClock(nowMs)} WIB
            </span>
            <button
              type="button"
              onClick={() => chooseDay(todayIdx)}
              className="yh-press rounded-full border border-[var(--yh-border-surface)] px-3 py-1 text-xs font-semibold text-[var(--yh-accent-text)] transition-colors hover:border-[var(--yh-accent)]"
            >
              Hari ini
            </button>
          </div>
        ) : (
          <span className="rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--yh-text-muted)]">
            {wibClock(nowMs)} WIB
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void toggleReminders()}
          aria-pressed={remindersOn}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
            remindersOn
              ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
              : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
          }`}
        >
          <Bell className="h-3.5 w-3.5" aria-hidden="true" />
          {remindersOn ? "Pengingat rilis aktif" : "Ingatkan 10 menit sebelum tayang"}
        </button>
        {reminderNotice ? (
          <span role="status" className="text-[11px] text-[var(--yh-text-muted)]">
            {reminderNotice}
          </span>
        ) : null}
      </div>

      {day && day.items.length > 0 ? (
        <ol className="space-y-2" aria-live="polite">
          {day.items.map((anime, index) => {
            const state = airStateOf(anime, isToday, nowOfDay);
            const at = airingSeconds(anime.airingTime);
            const countdown = state === "soon" && at !== null ? at - nowOfDay : null;
            const mm = countdown != null ? String(Math.floor(countdown / 60)).padStart(2, "0") : "";
            const ss = countdown != null ? String(countdown % 60).padStart(2, "0") : "";

            return (
              <li
                key={anime.id}
                className={`yh-enter-item flex items-stretch gap-2 transition-opacity sm:gap-3 ${
                  state === "done" ? "opacity-60" : ""
                }`}
                style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
              >
                <div className="w-12 shrink-0 pt-3 text-right">
                  <span className="block text-sm font-semibold tabular-nums text-[var(--yh-text-primary)]">
                    {anime.airingTime ?? "--:--"}
                  </span>
                  <span className="text-[10px] uppercase tracking-wide text-[var(--yh-text-muted)]">WIB</span>
                </div>
                <div className="relative flex w-3 shrink-0 justify-center">
                  <span className="absolute inset-y-0 w-px bg-[var(--yh-border-surface)]" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className={`relative mt-4 h-2 w-2 rounded-full ${
                      state === "live"
                        ? "yh-dot-live bg-[var(--yh-accent)]"
                        : state === "soon"
                          ? "bg-[var(--yh-accent)]"
                          : "bg-[var(--yh-border-surface)]"
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onSelect(anime.slug)}
                  className="yh-press group flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-2 text-left shadow-[var(--yh-shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--yh-accent)]"
                >
                  <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--yh-bg-muted)]">
                    <span className="block h-full w-full transition-transform duration-300 group-hover:scale-105">
                      <Poster src={anime.posterUrl} alt={`Poster ${anime.title}`} sizes="48px" />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-[var(--yh-text-primary)]">
                      {anime.title}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--yh-text-muted)]">
                      {state === "live" ? (
                        <span className="rounded-full bg-[var(--yh-accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--yh-accent-text)]">
                          Sedang tayang
                        </span>
                      ) : null}
                      {state === "soon" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-accent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--yh-accent-text)] tabular-nums">
                          <Clock3 className="h-3 w-3" aria-hidden="true" />
                          {mm}:{ss}
                        </span>
                      ) : null}
                      {state === "done" ? (
                        <span className="rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[10px] font-medium">
                          Sudah tayang
                        </span>
                      ) : null}
                      {state === "coming" ? (
                        <span className="rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[10px] font-semibold">
                          Segera Tayang
                        </span>
                      ) : null}
                      {anime.airingEpisode ? (
                        <span className="rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[10px] font-semibold tabular-nums">
                          Episode {anime.airingEpisode}
                        </span>
                      ) : null}
                      <span>{anime.type ?? "Anime"}</span>
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[var(--yh-text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--yh-accent-text)]"
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-center">
          <CalendarClock className="h-6 w-6 text-[var(--yh-text-muted)]" aria-hidden="true" />
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Belum ada jadwal rilis untuk {day?.label ?? "hari ini"}.
          </p>
          {!isToday && data ? (
            <button
              type="button"
              onClick={() => chooseDay(todayIdx)}
              className="yh-press mt-1 rounded-full border border-[var(--yh-border-surface)] px-3 py-1 text-xs font-semibold text-[var(--yh-accent-text)] transition-colors hover:border-[var(--yh-accent)]"
            >
              Kembali ke hari ini
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

function StatePanel({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
        <Sparkles className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-[var(--yh-text-primary)]">{title}</h2>
      <p className="max-w-md text-sm leading-relaxed text-[var(--yh-text-secondary)]">{message}</p>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-2 rounded-full bg-[var(--yh-accent)] px-4 py-2 text-sm font-semibold text-[var(--yh-accent-fg)] transition-colors hover:bg-[var(--yh-accent-hover)]"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

function HighlightedText({ text, query }: { text: string; query?: string }) {
  const tokens = (query ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (tokens.length === 0) return <>{text}</>;

  const regex = new RegExp(`(${tokens.join("|")})`, "gi");
  const parts = text.split(regex);
  const lowered = tokens.map((token) => token.toLowerCase());

  return (
    <>
      {parts.map((part, index) =>
        lowered.includes(part.toLowerCase()) ? (
          <mark
            key={`${part}-${index}`}
            className="rounded bg-transparent p-0 text-[var(--yh-accent-text)]"
          >
            {part}
          </mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </>
  );
}

function CatalogCard({
  anime,
  onSelect,
  highlight,
}: {
  anime: CatalogItem;
  onSelect: () => void;
  highlight?: string;
}) {
  const showProgress = needsMoreEpisodes(anime);
  const { ref, inView } = useInView<HTMLButtonElement>();

  return (
    <button
      ref={ref}
      data-revealed={inView}
      type="button"
      onClick={onSelect}
      className="yh-reveal yh-card-sheen yh-card-lift group flex flex-col overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-left shadow-[var(--yh-shadow-card)] hover:border-[var(--yh-accent)]"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-[var(--yh-bg-muted)]">
        <ViewTransition
          name={`anime-poster-${anime.slug}`}
          share="yh-poster"
          default="none"
        >
          <Poster
            src={anime.posterUrl}
            alt={`Poster ${anime.title}`}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
          />
        </ViewTransition>
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 to-transparent" />
        <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
          {sourceStatusLabel(anime.sourceStatus)}
        </span>
        <span className="absolute bottom-2 left-2 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
          {anime.publicationStatus === "COMING_SOON"
            ? releaseWindowLabel(anime)
              ? `Rilis ${releaseWindowLabel(anime)}`
              : "Segera"
            : coverageLabel(anime)}
        </span>
        {showProgress ? (
          <span className="absolute right-2 top-2 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-semibold text-amber-950 backdrop-blur">
            Sedang Dilengkapi
          </span>
        ) : null}
      </div>
      <div className="p-2.5">
        <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--yh-text-primary)]">
          <HighlightedText text={anime.title} query={highlight} />
        </h2>
        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--yh-text-muted)]">
          <Tv2 className="h-3 w-3" aria-hidden="true" />
          {anime.type ?? "Anime"}
          {anime.year ? ` · ${anime.year}` : ""}
        </p>
      </div>
    </button>
  );
}

function Pagination({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  for (let index = 1; index <= totalPages; index += 1) {
    if (
      index === 1 ||
      index === totalPages ||
      Math.abs(index - page) <= 1
    ) {
      pages.push(index);
    }
  }

  return (
    <nav
      aria-label="Paginasi katalog"
      className="flex flex-wrap items-center justify-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        aria-label="Halaman sebelumnya"
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      {pages.map((value, index) => (
        <span key={value} className="flex items-center gap-1.5">
          {index > 0 && value - pages[index - 1] > 1 ? (
            <span className="px-1 text-xs text-[var(--yh-text-muted)]">…</span>
          ) : null}
          <button
            type="button"
            onClick={() => onPage(value)}
            aria-current={value === page ? "page" : undefined}
            className={`min-w-8 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              value === page
                ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
            }`}
          >
            {value}
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={page >= totalPages}
        aria-label="Halaman berikutnya"
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}

function SearchResults({
  text,
  tab,
  page,
  year,
  type,
  genre,
  onPageChange,
  onFilterChange,
  onSelect,
}: {
  text: string;
  tab: CatalogTab;
  page: number;
  year: number | null;
  type: string | null;
  genre: string | null;
  onPageChange: (page: number) => void;
  onFilterChange: (filters: { year?: string | null; type?: string | null; genre?: string | null }) => void;
  onSelect: (slug: string) => void;
}) {
  const {
    items,
    total,
    page: currentPage,
    totalPages,
    loading,
    error,
    retry,
  } = useCatalogSearch({
    text,
    tab,
    page,
    pageSize: PAGE_SIZE,
    sort: "relevance",
    year,
    type,
    genre,
  });

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 12 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[2/3] yh-shimmer rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <StatePanel
        title="Pencarian gagal"
        message={error}
        action={{ label: "Coba lagi", onClick: retry }}
      />
    );
  }

  if (items.length === 0) {
    return (
      <StatePanel
        title="Judul tidak ditemukan"
        message="Coba gunakan kata kunci lain atau pilih tab Siap Ditonton / Segera Tayang."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--yh-text-muted)]">
          {total} hasil untuk “{text.trim()}”
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter tahun"
            value={year ?? ""}
            onChange={(event) =>
              onFilterChange({ year: event.target.value || "all" })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="">Semua tahun</option>
            {YEAR_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter tipe"
            value={type ?? ""}
            onChange={(event) =>
              onFilterChange({ type: event.target.value || null })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="">Semua tipe</option>
            {TYPE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter genre"
            value={genre ?? ""}
            onChange={(event) =>
              onFilterChange({ genre: event.target.value || null })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="">Semua genre</option>
            {GENRE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="yh-stagger grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((anime) => (
          <CatalogCard
            key={anime.id}
            anime={anime}
            highlight={text}
            onSelect={() => onSelect(anime.slug)}
          />
        ))}
      </div>
      <Pagination page={currentPage} totalPages={totalPages} onPage={onPageChange} />
    </div>
  );
}

function CatalogPage({
  tab,
  page,
  sort,
  year,
  type,
  genre,
  season,
  studio,
  onPageChange,
  onSelect,
}: {
  tab: CatalogTab;
  page: number;
  sort: CatalogSort;
  year: number | null;
  type: string | null;
  genre: string | null;
  season?: string | null;
  studio?: string | null;
  onPageChange: (page: number) => void;
  onSelect: (slug: string) => void;
}) {
  const {
    items,
    total,
    page: currentPage,
    totalPages,
    status,
    error,
    retry,
  } = useCatalogPage({ tab, page, pageSize: PAGE_SIZE, sort, year, type, genre, season, studio });

  if (status === "loading-first") {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 12 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[2/3] yh-shimmer rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
          />
        ))}
      </div>
    );
  }

  if (status === "error" && items.length === 0) {
    return (
      <StatePanel
        title="Gagal memuat katalog"
        message={error ?? "Katalog sedang tidak dapat dijangkau."}
        action={{ label: "Coba lagi", onClick: retry }}
      />
    );
  }

  if (items.length === 0) {
    return (
      <StatePanel
        title="Belum ada anime untuk ditampilkan"
        message="Coba ganti filter atau tunggu collector menambahkan judul baru."
      />
    );
  }

  return (
    <div className="space-y-5">
      <Pagination page={currentPage} totalPages={totalPages} onPage={onPageChange} />
      <div className="yh-stagger grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((anime) => (
          <CatalogCard key={anime.id} anime={anime} onSelect={() => onSelect(anime.slug)} />
        ))}
      </div>
      {error ? (
        <p className="text-center text-xs text-red-400">
          Pembaruan katalog tertunda. Data yang tampil mungkin belum terbaru.
        </p>
      ) : null}
      <Pagination page={currentPage} totalPages={totalPages} onPage={onPageChange} />
    </div>
  );
}

const PROGRESS_PREFIX = "animehub:progress:";

type ProgressEntry = {
  slug: string;
  title: string;
  posterUrl: string | null;
  episodeId: string;
  episodeLabel: string;
  episodeNumber: number | null;
  time: number;
  duration: number | null;
  updatedAt: number;
};

function readProgressEntries(): ProgressEntry[] {
  if (typeof window === "undefined") return [];
  const entries: ProgressEntry[] = [];
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key || !key.startsWith(PROGRESS_PREFIX)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<ProgressEntry>;
      if (typeof parsed.episodeId !== "string" || typeof parsed.updatedAt !== "number") {
        continue;
      }
      entries.push({
        slug: typeof parsed.slug === "string" ? parsed.slug : key.slice(PROGRESS_PREFIX.length),
        title: typeof parsed.title === "string" ? parsed.title : "Anime",
        posterUrl: typeof parsed.posterUrl === "string" ? parsed.posterUrl : null,
        episodeId: parsed.episodeId,
        episodeLabel: typeof parsed.episodeLabel === "string" ? parsed.episodeLabel : "Episode",
        episodeNumber:
          typeof parsed.episodeNumber === "number" ? parsed.episodeNumber : null,
        time: typeof parsed.time === "number" ? parsed.time : 0,
        duration: typeof parsed.duration === "number" ? parsed.duration : null,
        updatedAt: parsed.updatedAt,
      });
    }
  } catch {
    // data progres rusak: abaikan
  }
  return entries.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8);
}

type TrackStatus = "watching" | "planned" | "completed";

interface TrackEntry {
  status: TrackStatus;
  score: number | null;
  updatedAt: number;
}

const TRACK_PREFIX = "animehub:track:";
const TRACK_LABELS: Record<TrackStatus, string> = {
  watching: "Sedang ditonton",
  planned: "Ingin ditonton",
  completed: "Selesai",
};

function readTrack(slug: string): TrackEntry | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${TRACK_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TrackEntry>;
    const status = parsed.status;
    if (status !== "watching" && status !== "planned" && status !== "completed") return null;
    return {
      status,
      score: typeof parsed.score === "number" ? parsed.score : null,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeTrack(slug: string, entry: TrackEntry | null) {
  try {
    if (!entry) window.localStorage.removeItem(`${TRACK_PREFIX}${slug}`);
    else window.localStorage.setItem(`${TRACK_PREFIX}${slug}`, JSON.stringify(entry));
  } catch {
    // localStorage tidak tersedia
  }
}

function ContinueWatching({
  onOpen,
}: {
  onOpen: (slug: string, episodeNumber: number | null) => void;
}) {
  const [entries, setEntries] = useState<ProgressEntry[]>([]);

  useEffect(() => {
    const load = () => setEntries(readProgressEntries());
    load();
    window.addEventListener("focus", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("focus", load);
      window.removeEventListener("storage", load);
    };
  }, []);

  if (entries.length === 0) return null;

  return (
    <section
      aria-label="Lanjut tonton"
      className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5"
    >
      <div className="mb-3 flex items-center gap-2">
        <Clock3 className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">Lanjut tonton</h2>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => {
          const percent =
            entry.duration && entry.duration > 0
              ? Math.min(100, Math.round((entry.time / entry.duration) * 100))
              : null;
          return (
            <li key={entry.slug}>
              <button
                type="button"
                onClick={() => onOpen(entry.slug, entry.episodeNumber)}
                className="flex w-full items-center gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-2.5 text-left transition-colors hover:border-[var(--yh-accent)]"
              >
                <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--yh-bg-card)]">
                  <Poster src={entry.posterUrl} alt="" sizes="48px" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[var(--yh-text-primary)]">
                    {entry.title}
                  </span>
                  <span className="block truncate text-xs text-[var(--yh-text-secondary)]">
                    {entry.episodeLabel}
                  </span>
                  {percent !== null ? (
                    <span
                      className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-[var(--yh-border-surface)]"
                      aria-hidden="true"
                    >
                      <span
                        className="block h-full rounded-full bg-[var(--yh-accent)]"
                        style={{ width: `${percent}%` }}
                      />
                    </span>
                  ) : null}
                </span>
                <Play className="h-4 w-4 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function FavoritesView({ onSelect }: { onSelect: (slug: string) => void }) {
  const [entries, setEntries] = useState<ReturnType<typeof readAnimeFavorites>>([]);

  useEffect(() => {
    const load = () => setEntries(readAnimeFavorites());
    load();
    window.addEventListener("focus", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("focus", load);
      window.removeEventListener("storage", load);
    };
  }, []);

  if (entries.length === 0) {
    return (
      <section className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-center shadow-[var(--yh-shadow-card)]">
        <Heart className="mx-auto h-6 w-6 text-[var(--yh-accent-text)]" aria-hidden="true" />
        <h2 className="mt-2 text-sm font-semibold text-[var(--yh-text-primary)]">
          Belum ada judul favorit
        </h2>
        <p className="mt-1 text-xs text-[var(--yh-text-muted)]">
          Tekan &quot;Tambah ke Favorit&quot; di halaman anime untuk menyimpannya di sini.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Favorit saya"
      className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5"
    >
      <div className="mb-3 flex items-center gap-2">
        <Heart className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">Favorit saya</h2>
        <span className="ml-auto text-xs text-[var(--yh-text-muted)]">
          {entries.length} judul
        </span>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <li
            key={entry.slug}
            className="flex items-center gap-2 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-2.5"
          >
            <button
              type="button"
              onClick={() => onSelect(entry.slug)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--yh-bg-card)]">
                <Poster src={entry.posterUrl} alt="" sizes="48px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[var(--yh-text-primary)]">
                  {entry.title}
                </span>
                <span className="block text-xs text-[var(--yh-text-secondary)]">Tonton</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                removeAnimeFavorite(entry.slug);
                setEntries(readAnimeFavorites());
              }}
              aria-label={`Hapus ${entry.title} dari favorit`}
              className="rounded-full p-2 text-[var(--yh-text-muted)] transition-colors hover:bg-[var(--yh-bg-card)] hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Player({
  detail,
  selectedEpisodeId,
  onSelectEpisode,
}: {
  detail: AnimeDetailData;
  selectedEpisodeId: string | null;
  onSelectEpisode: (episode: Episode | null) => void;
}) {
  const [selectedStreamId, setSelectedStreamId] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);
  // Embed hanya dipakai sebagai cadangan: server lebih dulu mencoba me-resolve
  // URL video langsung supaya tidak bergantung pada iklan/pop-up situs embed.
  const [embedFallback, setEmbedFallback] = useState(false);

  const episodes = useMemo(
    () =>
      [...detail.episodes].sort((a, b) => {
        if (a.isSpecial !== b.isSpecial) return a.isSpecial ? 1 : -1;
        const an = a.number ?? Number.POSITIVE_INFINITY;
        const bn = b.number ?? Number.POSITIVE_INFINITY;
        if (an !== bn) return an - bn;
        return a.episodeKey.localeCompare(b.episodeKey);
      }),
    [detail.episodes]
  );
  const selectedEpisode = episodes.find((episode) => episode.id === selectedEpisodeId) ?? null;

  // Episode resmi yang belum punya sumber terverifikasi ditampilkan sebagai
  // baris "belum tersedia" supaya penonton tahu celahnya, bukan judulnya hilang.
  const totalEpisodes = detail.anime.totalEpisodes ?? 0;
  const missingEpisodes = useMemo(() => {
    if (totalEpisodes <= 0 || totalEpisodes > 600) return [] as number[];
    const have = new Set<number>();
    for (const episode of episodes) {
      if (!episode.isSpecial && typeof episode.number === "number") have.add(episode.number);
    }
    const out: number[] = [];
    for (let number = 1; number <= totalEpisodes; number += 1) {
      if (!have.has(number)) out.push(number);
    }
    return out;
  }, [episodes, totalEpisodes]);

  const selectedStream =
    selectedEpisode?.streams.find((stream) => stream.id === selectedStreamId) ??
    selectedEpisode?.streams[0] ??
    null;

  const selectedIndex = selectedEpisode
    ? episodes.findIndex((episode) => episode.id === selectedEpisode.id)
    : -1;
  const previousEpisode = selectedIndex > 0 ? episodes[selectedIndex - 1] : null;
  const nextEpisode =
    selectedIndex >= 0 && selectedIndex < episodes.length - 1
      ? episodes[selectedIndex + 1]
      : null;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerRef = useRef<HTMLElement | null>(null);
  const lastSavedRef = useRef(0);
  const userMutedRef = useRef(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [nativeHls, setNativeHls] = useState(false);
  const progressKey = `animehub:progress:${detail.anime.slug}`;

  useEffect(() => {
    const probe = document.createElement("video");
    setNativeHls(Boolean(probe.canPlayType("application/vnd.apple.mpegurl")));
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowLeft" && previousEpisode) {
        event.preventDefault();
        playEpisode(previousEpisode);
      } else if (event.key === "ArrowRight" && nextEpisode) {
        event.preventDefault();
        playEpisode(nextEpisode);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const toggleFullscreen = () => {
    const element = playerRef.current;
    if (!element) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void element.requestFullscreen?.();
  };

  // Batalkan bisu otomatis (mis. kebijakan autoplay browser) tanpa melawan
  // pilihan pengguna yang memang menekan tombol mute.
  const ensureAudioOn = () => {
    const video = videoRef.current;
    if (!video || !video.muted || userMutedRef.current) return;
    video.muted = false;
    if (video.volume === 0) video.volume = 1;
    setAudioMuted(false);
  };

  const toggleAudio = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      video.muted = false;
      if (video.volume === 0) video.volume = 1;
    } else {
      video.muted = true;
    }
    userMutedRef.current = video.muted;
    setAudioMuted(video.muted || video.volume === 0);
  };

  useEffect(() => {
    setVideoError(false);
    setEmbedFallback(false);
    setAudioMuted(false);
    userMutedRef.current = false;
    // Jangan biarkan pemutar mewarisi status bisu dari stream sebelumnya.
    const video = videoRef.current;
    if (video) {
      video.muted = false;
      if (video.volume === 0) video.volume = 1;
    }
  }, [selectedStreamId, selectedEpisodeId]);

  // Jemput stream bisu: kalau sudah diputar beberapa detik tapi browser belum
  // menerima satu byte audio pun, pindah ke server berikutnya / embed.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selectedStream || embedFallback) return;
    let timer = 0;
    const check = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const element = videoRef.current as
          | (HTMLVideoElement & { webkitAudioDecodedByteCount?: number })
          | null;
        if (!element) return;
        const decoded = element.webkitAudioDecodedByteCount;
        if (typeof decoded === "number" && decoded === 0 && element.currentTime > 2) {
          if (tryNextStream()) return;
          if (selectedStream.embedUrl) setEmbedFallback(true);
          else setVideoError(true);
        }
      }, 6000);
    };
    video.addEventListener("playing", check);
    return () => {
      video.removeEventListener("playing", check);
      window.clearTimeout(timer);
    };
  }, [selectedStream, embedFallback]);

  function playEpisode(episode: Episode) {
    onSelectEpisode(episode);
    setSelectedStreamId(episode.streams[0]?.id ?? null);
    setVideoError(false);
    setEmbedFallback(false);
  }

  const selectStream = (stream: EpisodeStream) => {
    setSelectedStreamId(stream.id);
    setVideoError(false);
    setEmbedFallback(false);
  };

  function tryNextStream(): boolean {
    const list = selectedEpisode?.streams ?? [];
    const index = list.findIndex((stream) => stream.id === selectedStream?.id);
    const next = index >= 0 ? list[index + 1] : undefined;
    if (!next) return false;
    setSelectedStreamId(next.id);
    setEmbedFallback(false);
    setVideoError(false);
    return true;
  }

  // HLS: Safari memutar .m3u8 secara native, Chromium butuh hls.js.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selectedStream || embedFallback) return;
    if (selectedStream.mediaType !== "hls") return;
    if (video.canPlayType("application/vnd.apple.mpegurl")) return;
    let destroyed = false;
    let instance: { destroy: () => void } | null = null;
    void import("hls.js")
      .then(({ default: Hls }) => {
        if (destroyed || !Hls.isSupported()) return;
        const hls = new Hls();
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          hls.destroy();
          if (tryNextStream()) return;
          if (selectedStream.embedUrl) setEmbedFallback(true);
          else setVideoError(true);
        });
        hls.loadSource(`/api/animehub/stream/${selectedStream.id}`);
        hls.attachMedia(video);
        instance = hls;
      })
      .catch(() => undefined);
    return () => {
      destroyed = true;
      instance?.destroy();
    };
  }, [selectedStream, embedFallback]);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video || !selectedEpisode) return;
    try {
      const raw = window.localStorage.getItem(progressKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as { episodeId?: string; time?: number };
      if (
        saved.episodeId === selectedEpisode.id &&
        typeof saved.time === "number" &&
        saved.time > 5
      ) {
        video.currentTime = saved.time;
      }
    } catch {
      // abaikan data progres yang rusak
    }
  };

  const saveProgress = () => {
    const video = videoRef.current;
    if (!video || !selectedEpisode) return;
    // eslint-disable-next-line react-hooks/purity -- dipanggil dari handler onTimeUpdate, bukan saat render.
    const now = Date.now();
    if (now - lastSavedRef.current < 5000) return;
    lastSavedRef.current = now;
    try {
      window.localStorage.setItem(
        progressKey,
        JSON.stringify({
          slug: detail.anime.slug,
          title: detail.anime.title,
          posterUrl: detail.anime.posterUrl ?? null,
          episodeId: selectedEpisode.id,
          episodeLabel: episodeLabel(selectedEpisode),
          episodeNumber: selectedEpisode.number ?? null,
          time: video.currentTime,
          duration: Number.isFinite(video.duration) ? video.duration : null,
          updatedAt: now,
        }),
      );
    } catch {
      // penyimpanan penuh/privat: abaikan
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section
        ref={playerRef}
        className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--yh-accent-text)]">
              Pemutar
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-[var(--yh-text-primary)]">
              {selectedEpisode ? episodeLabel(selectedEpisode) : "Pilih episode"}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {selectedEpisode ? (
              <>
                <button
                  type="button"
                  onClick={() => previousEpisode && playEpisode(previousEpisode)}
                  disabled={!previousEpisode}
                  aria-label="Episode sebelumnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => nextEpisode && playEpisode(nextEpisode)}
                  disabled={!nextEpisode}
                  aria-label="Episode berikutnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            ) : null}
            {selectedStream ? (
              <span className="rounded-full bg-[var(--yh-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--yh-accent-text)]">
                {selectedStream.quality || "Default"}
              </span>
            ) : null}
            <button
              type="button"
              onClick={toggleAudio}
              aria-label={audioMuted ? "Nyalakan suara" : "Bisukan suara"}
              title={audioMuted ? "Nyalakan suara" : "Bisukan suara"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
            >
              {audioMuted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? "Keluar dari layar penuh" : "Layar penuh"}
              title={fullscreen ? "Keluar dari layar penuh" : "Layar penuh"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
            >
              {fullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div
          className={
            fullscreen
              ? "relative h-full w-full overflow-hidden bg-black"
              : "relative aspect-video overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-black"
          }
        >
          {!selectedEpisode ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-white/70">
              <Play className="h-8 w-8 text-white/80" aria-hidden="true" />
              Pilih salah satu episode untuk mulai menonton.
            </div>
          ) : !selectedStream ? (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-white/70">
              Stream episode ini belum tersedia.
            </div>
          ) : embedFallback && selectedStream.embedUrl ? (
            <iframe
              key={selectedStream.id}
              src={selectedStream.embedUrl}
              title={`${detail.anime.title} - ${selectedEpisode ? episodeLabel(selectedEpisode) : "Episode"}`}
              className="h-full w-full bg-black"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="origin"
              sandbox="allow-scripts allow-same-origin allow-forms allow-presentation allow-popups allow-popups-to-escape-sandbox"
            />
          ) : videoError ? (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-red-200">
              Video belum dapat diputar. Coba episode lain atau muat ulang halaman.
            </div>
          ) : (
            <video
              key={selectedStream.id}
              ref={videoRef}
              src={
                selectedStream.mediaType === "hls" && !nativeHls
                  ? undefined
                  : `/api/animehub/stream/${selectedStream.id}`
              }
              poster={detail.anime.posterUrl ?? undefined}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full bg-black"
              onError={() => {
                if (tryNextStream()) return;
                if (selectedStream.embedUrl) setEmbedFallback(true);
                else setVideoError(true);
              }}
              onLoadedMetadata={handleLoadedMetadata}
              onPlaying={ensureAudioOn}
              onVolumeChange={(event) =>
                setAudioMuted(event.currentTarget.muted || event.currentTarget.volume === 0)
              }
              onTimeUpdate={saveProgress}
              onEnded={() => {
                if (nextEpisode) playEpisode(nextEpisode);
              }}
            />
          )}
          {audioMuted && !embedFallback && !videoError && selectedStream ? (
            <button
              type="button"
              onClick={toggleAudio}
              className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition-colors hover:bg-black/90"
            >
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              Suara mati — nyalakan
            </button>
          ) : null}
        </div>

        {selectedEpisode && selectedEpisode.streams.length > 1 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--yh-text-muted)]">Kualitas</span>
            {selectedEpisode.streams.map((stream) => (
              <button
                key={stream.id}
                type="button"
                onClick={() => selectStream(stream)}
                title={stream.server ? `Sumber: ${stream.server}` : undefined}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  stream.id === selectedStream?.id
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                }`}
              >
                {stream.quality || "Default"}
                {stream.server ? (
                  <span className="ml-1.5 opacity-70">{stream.server}</span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
        {selectedEpisode?.title ? (
          <p className="mt-3 line-clamp-1 text-xs text-[var(--yh-text-muted)]">
            {selectedEpisode.title}
          </p>
        ) : null}
      </section>

      <aside className="flex max-h-[560px] flex-col rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">Daftar episode</h2>
          <span className="text-xs text-[var(--yh-text-muted)]">
            {totalEpisodes > 0
              ? `${episodes.filter((e) => !e.isSpecial).length} / ${totalEpisodes} episode`
              : `${episodes.length} episode`}
          </span>
        </div>
        <a
          href={`https://github.com/yasszz0909-ai/AnimeData/issues/new?labels=lapor-tautan&title=${encodeURIComponent(
            `Lapor tautan rusak: ${detail.anime.slug}`,
          )}&body=${encodeURIComponent(
            `slug: ${detail.anime.slug}\njudul: ${detail.anime.title}\n\nTautan/episode yang rusak:\n`,
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-2 inline-flex items-center gap-1.5 self-start text-[11px] font-semibold text-[var(--yh-text-muted)] underline-offset-2 transition-colors hover:text-[var(--yh-accent-text)] hover:underline"
        >
          <Flag className="h-3 w-3" aria-hidden="true" />
          Lapor tautan rusak
        </a>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
          {episodes.map((episode, index) => {
            const active = episode.id === selectedEpisode?.id;
            return (
              <button
                key={episode.id}
                type="button"
                onClick={() => playEpisode(episode)}
                aria-pressed={active}
                style={{ animationDelay: `${Math.min(index, 8) * 24}ms` }}
                className={`yh-enter-item flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-[color,background-color,border-color,transform] hover:translate-x-0.5 ${
                  active
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
                }`}
              >
                <span className="font-medium">{episodeLabel(episode)}</span>
                <span className="shrink-0 text-[10px] text-[var(--yh-text-muted)]">
                  {episode.streams.length} stream
                </span>
              </button>
            );
          })}
          {missingEpisodes.map((number, index) => (
            <div
              key={`missing-${number}`}
              style={{ animationDelay: `${Math.min(index, 8) * 24}ms` }}
              className="yh-enter-item flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--yh-border-surface)] px-3 py-2.5 text-left text-sm text-[var(--yh-text-muted)]"
            >
              <span className="font-medium">Episode {number}</span>
              <span className="shrink-0 text-[10px]">Belum tersedia</span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

function AnimeDetail({
  slug,
  onBack,
  onSelectSlug,
  episodeNumber,
  onEpisodeChange,
}: {
  slug: string;
  onBack: () => void;
  onSelectSlug?: (slug: string) => void;
  episodeNumber?: number | null;
  onEpisodeChange?: (episode: Episode) => void;
}) {
  const { detail, loading, error, notFound } = useAnimeDetail(slug);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const [track, setTrack] = useState<TrackEntry | null>(null);
  const appliedEpisodeRef = useRef<string | null>(null);

  useEffect(() => {
    setFavorite(isAnimeFavorite(slug));
    setTrack(readTrack(slug));
  }, [slug]);

  useEffect(() => {
    setSelectedEpisodeId(null);
    appliedEpisodeRef.current = null;
  }, [slug]);

  useEffect(() => {
    if (!detail || episodeNumber == null) return;
    const key = `${slug}:${episodeNumber}`;
    if (appliedEpisodeRef.current === key) return;
    appliedEpisodeRef.current = key;
    const match =
      detail.episodes.find((episode) => episode.number === episodeNumber) ??
      detail.episodes.find((episode) => episode.episodeKey === String(episodeNumber));
    if (match) setSelectedEpisodeId(match.id);
  }, [detail, episodeNumber, slug]);

  if (loading && !detail) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--yh-text-muted)]" aria-label="Memuat" />
      </div>
    );
  }

  if (notFound || (!detail && !error)) {
    return (
      <StatePanel
        title="Anime tidak ditemukan"
        message="Judul ini sudah tidak tersedia di katalog publik."
        action={{ label: "Kembali ke katalog", onClick: onBack }}
      />
    );
  }

  if (!detail) {
    return (
      <StatePanel
        title="Gagal memuat detail"
        message={error ?? "Detail anime belum dapat dimuat."}
        action={{ label: "Kembali ke katalog", onClick: onBack }}
      />
    );
  }

  const playable = detail.anime.publicationStatus === "PLAYABLE";
  const episodeCount = detail.episodes.length;

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali ke katalog
      </button>

      <div className="relative overflow-hidden rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] sm:p-7">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--yh-accent-soft)] blur-3xl" />
        <div className="relative grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
          <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)]">
            <ViewTransition
              name={`anime-poster-${detail.anime.slug}`}
              share="yh-poster"
              default="none"
            >
              <Poster
                src={detail.anime.posterUrl}
                alt={`Poster ${detail.anime.title}`}
                sizes="(max-width: 640px) 180px, 180px"
                priority
              />
            </ViewTransition>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--yh-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--yh-accent-text)]">
                {sourceStatusLabel(detail.anime.sourceStatus)}
              </span>
              <span className="rounded-full bg-[var(--yh-bg-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--yh-text-secondary)]">
                {publicationLabel(detail.anime.publicationStatus)}
              </span>
              {detail.anime.publicationStatus === "COMING_SOON" &&
              releaseWindowLabel(detail.anime) ? (
                <span className="rounded-full bg-[var(--yh-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--yh-accent-text)]">
                  Rilis {releaseWindowLabel(detail.anime)}
                </span>
              ) : null}
              {needsMoreEpisodes(detail.anime) ? (
                <span className="rounded-full bg-amber-400/90 px-2.5 py-1 text-[11px] font-semibold text-amber-950">
                  Sedang Dilengkapi
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--yh-text-primary)] sm:text-4xl">
              {detail.anime.title}
            </h1>
            {detail.anime.titleAlt ? (
              <p className="mt-1 text-sm text-[var(--yh-text-muted)]">{detail.anime.titleAlt}</p>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setFavorite(
                  toggleAnimeFavorite({
                    slug: detail.anime.slug,
                    title: detail.anime.title,
                    posterUrl: detail.anime.posterUrl ?? null,
                  }),
                );
              }}
              aria-pressed={favorite}
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                favorite
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${favorite ? "fill-current" : ""}`}
                aria-hidden="true"
              />
              {favorite ? "Tersimpan di Favorit" : "Tambah ke Favorit"}
            </button>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {(Object.keys(TRACK_LABELS) as TrackStatus[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={track?.status === status}
                  onClick={() => {
                    const next =
                      track?.status === status
                        ? null
                        : { status, score: track?.score ?? null, updatedAt: Date.now() };
                    writeTrack(slug, next);
                    setTrack(next);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    track?.status === status
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                      : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                  }`}
                >
                  {TRACK_LABELS[status]}
                </button>
              ))}
              <label className="ml-1 inline-flex items-center gap-1.5 text-xs text-[var(--yh-text-secondary)]">
                Skor
                <select
                  value={track?.score ?? ""}
                  onChange={(event) => {
                    const score = event.target.value ? Number(event.target.value) : null;
                    const next: TrackEntry = {
                      status: track?.status ?? "watching",
                      score,
                      updatedAt: Date.now(),
                    };
                    writeTrack(slug, next);
                    setTrack(next);
                  }}
                  className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-2 py-1 text-xs text-[var(--yh-text-primary)]"
                >
                  <option value="">–</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[var(--yh-text-secondary)]">
              {detail.anime.type ? <span>{detail.anime.type}</span> : null}
              {detail.anime.year ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  {detail.anime.year}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <Tv2 className="h-4 w-4" aria-hidden="true" />
                {playable
                  ? detail.anime.totalEpisodes && detail.anime.totalEpisodes > 0
                    ? `${detail.anime.verifiedEpisodeCount ?? episodeCount}/${detail.anime.totalEpisodes} episode siap`
                    : `${episodeCount} episode siap`
                  : "Belum tayang"}
              </span>
            </div>
            {detail.anime.studio || detail.anime.season ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {detail.anime.studio ? (
                  <Link
                    href={`/apps/anime-hub/studio/${encodeURIComponent(detail.anime.studio)}`}
                    className="rounded-full border border-[var(--yh-border-surface)] px-2.5 py-1 text-[11px] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent)]"
                  >
                    Studio: {detail.anime.studio}
                  </Link>
                ) : null}
                {detail.anime.season ? (
                  <span className="rounded-full border border-[var(--yh-border-surface)] px-2.5 py-1 text-[11px] text-[var(--yh-text-secondary)]">
                    {seasonLabel(detail.anime.season)}
                  </span>
                ) : null}
              </div>
            ) : null}
            {detail.anime.genres.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {detail.anime.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-[var(--yh-border-surface)] px-2.5 py-1 text-[11px] text-[var(--yh-text-secondary)]"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            ) : null}
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--yh-text-secondary)]">
              {detail.anime.synopsis || "Sinopsis belum tersedia."}
            </p>
            {detail.anime.trailerUrl ? (
              <button
                type="button"
                onClick={() => setTrailerOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--yh-accent)] px-4 py-2 text-xs font-semibold text-[var(--yh-accent-fg)] transition-opacity hover:opacity-90"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Trailer
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {onSelectSlug ? (
        <SimilarAnime
          slug={detail.anime.slug}
          genres={detail.anime.genres}
          year={detail.anime.year}
          onSelect={onSelectSlug}
        />
      ) : null}

      {playable ? (
        <Player
          detail={detail}
          selectedEpisodeId={selectedEpisodeId}
          onSelectEpisode={(episode) => {
            setSelectedEpisodeId(episode?.id ?? null);
            if (episode) onEpisodeChange?.(episode);
          }}
        />
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 text-sm text-[var(--yh-text-secondary)]">
          <Clock3 className="h-5 w-5 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
          Judul ini sudah masuk katalog sebagai segera tayang. Pemutar akan tersedia setelah episode
          pertama lolos verifikasi.
        </div>
      )}

      {trailerOpen && detail.anime.trailerUrl ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Trailer ${detail.anime.title}`}
          onClick={() => setTrailerOpen(false)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-2xl bg-black shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-2 text-xs text-white">
              <span className="truncate">{detail.anime.title} — Trailer</span>
              <button
                type="button"
                onClick={() => setTrailerOpen(false)}
                aria-label="Tutup trailer"
                className="rounded-full p-1 transition-colors hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="aspect-video">
              <iframe
                className="h-full w-full"
                src={trailerEmbedUrl(detail.anime.trailerUrl)}
                title={`Trailer ${detail.anime.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SimilarAnime({
  slug,
  genres,
  year,
  onSelect,
}: {
  slug: string;
  genres: string[];
  year: number | null;
  onSelect: (slug: string) => void;
}) {
  const [items, setItems] = useState<CatalogItem[]>([]);

  useEffect(() => {
    const params = new URLSearchParams({
      status: "ALL",
      page: "1",
      pageSize: "12",
      sort: "popular",
    });
    if (genres[0]) params.set("genre", genres[0]);
    else if (year) params.set("year", String(year));
    else return;

    let active = true;
    fetch(`/api/animehub/catalog/list?${params.toString()}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { items?: CatalogItem[] } | null) => {
        if (!active || !payload || !Array.isArray(payload.items)) return;
        setItems(payload.items.filter((item) => item.slug !== slug).slice(0, 6));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [slug, genres, year]);

  if (items.length === 0) return null;

  return (
    <section
      aria-label="Anime mirip"
      className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] sm:p-5"
    >
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">
          Mirip ini{genres[0] ? ` · ${genres[0]}` : ""}
        </h2>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item.slug)}
              className="flex w-full flex-col gap-1.5 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-2 text-left transition-colors hover:border-[var(--yh-accent)]"
            >
              <span className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[var(--yh-bg-card)]">
                <Poster src={item.posterUrl} alt="" sizes="120px" />
              </span>
              <span className="line-clamp-2 text-xs font-semibold text-[var(--yh-text-primary)]">
                {item.title}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AnimeHubContent({ watchSlug }: { watchSlug?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const tab: CatalogTab =
    tabParam === "COMING_SOON" ? "COMING_SOON" : tabParam === "PLAYABLE" ? "PLAYABLE" : "ALL";
  const scheduleView = searchParams.get("view") === "jadwal";
  const favoritesView = searchParams.get("view") === "favorit";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const year = parseYearParam(searchParams.get("year"));
  const typeFilter = searchParams.get("type");
  const genreFilter = searchParams.get("genre");
  const seasonFilter = searchParams.get("season");
  const studioFilter = searchParams.get("studio");
  const sortParam = searchParams.get("sort");
  const sortFilter: CatalogSort =
    sortParam === "popular" || sortParam === "newest" || sortParam === "title"
      ? sortParam
      : "random";
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const currentSeason =
    currentMonth <= 2 ? "WINTER" : currentMonth <= 5 ? "SPRING" : currentMonth <= 8 ? "SUMMER" : "FALL";
  const q = searchParams.get("q") ?? "";
  const dayParamRaw = searchParams.get("day");
  const dayParam = dayParamRaw != null && /^[0-6]$/.test(dayParamRaw) ? Number(dayParamRaw) : null;
  const episodeParam = searchParams.get("episode");
  const episodeNumber = episodeParam ? Number.parseInt(episodeParam, 10) : null;

  const [studioOptions, setStudioOptions] = useState<
    { name: string; count: number }[]
  >([]);
  useEffect(() => {
    let alive = true;
    fetch("/api/animehub/studios")
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (alive && Array.isArray(payload?.studios)) {
          setStudioOptions(payload.studios);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const [query, setQuery] = useState(q);
  const [suggestions, setSuggestions] = useState<CatalogItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const setParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      }
      const queryString = next.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    setQuery(q);
  }, [q]);

  useEffect(() => {
    const text = query.trim();
    if (text === q) return;
    const timer = window.setTimeout(() => {
      setParams(text ? { q: text, page: null, view: null } : { q: null, page: null });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [query, q, setParams]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        q: text,
        status: tab,
        pageSize: "6",
      });
      void fetch(`/api/animehub/search?${params.toString()}`, {
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : { items: [] }))
        .then((data: { items?: CatalogItem[] }) => setSuggestions(data.items ?? []))
        .catch(() => undefined);
    }, 150);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, tab]);

  const changePage = (nextPage: number) => {
    setParams({ page: nextPage > 1 ? String(nextPage) : null });
    window.scrollTo({ top: 160, behavior: "smooth" });
  };

  const openAnime = (slug: string) => {
    try {
      window.sessionStorage.setItem(LIST_STATE_KEY, searchParams.toString());
    } catch {
      // sessionStorage tidak tersedia
    }
    router.push(`/apps/anime-hub/watch/${slug}`);
    window.scrollTo({ top: 0 });
  };

  const backToList = () => {
    let saved = "";
    try {
      saved = window.sessionStorage.getItem(LIST_STATE_KEY) ?? "";
    } catch {
      // abaikan
    }
    router.push(saved ? `/apps/anime-hub?${saved}` : "/apps/anime-hub");
    window.scrollTo({ top: 0 });
  };

  const openEpisode = (slug: string, episodeNumber: number | null) => {
    try {
      window.sessionStorage.setItem(LIST_STATE_KEY, searchParams.toString());
    } catch {
      // sessionStorage tidak tersedia
    }
    const target =
      episodeNumber != null
        ? `/apps/anime-hub/watch/${slug}?episode=${episodeNumber}`
        : `/apps/anime-hub/watch/${slug}`;
    router.push(target);
    window.scrollTo({ top: 0 });
  };

  if (watchSlug) {
    return (
      <>
        <LiveBackdrop variant="anime" />
        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <AnimeDetail
            slug={watchSlug}
            onSelectSlug={openAnime}
            episodeNumber={Number.isFinite(episodeNumber) ? episodeNumber : null}
            onBack={backToList}
            onEpisodeChange={(episode) => {
              if (episode.number == null) return;
              setParams({ episode: String(episode.number) });
            }}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <LiveBackdrop variant="anime" />
      <div className="relative z-10 mx-auto w-full max-w-6xl space-y-6">
      <section className="yh-glass relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[var(--yh-accent-soft)] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 hidden h-96 w-96 -translate-y-1/2 rounded-full bg-gradient-to-br from-[var(--yh-accent)]/25 via-fuchsia-500/15 to-violet-500/10 blur-3xl sm:block"
        />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--yh-text-secondary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Anime Sub Indo
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-[var(--yh-text-primary)] sm:text-5xl">
            AnimeHub
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--yh-text-secondary)] sm:text-base">
            Tonton anime Sub Indo tanpa berpindah situs. Katalog ongoing, tamat, dan segera tayang;
            setiap episode baru tampil setelah lolos verifikasi metadata dan pemutaran.
          </p>
          <form
            onSubmit={(event) => event.preventDefault()}
            className="mt-5 flex max-w-xl items-center gap-2"
            role="search"
            data-tour="anime-search"
          >
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => {
                  window.setTimeout(() => setShowSuggestions(false), 120);
                }}
                type="search"
                placeholder="Cari judul anime..."
                aria-label="Cari judul anime"
                className="w-full rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] py-2.5 pl-10 pr-10 text-sm text-[var(--yh-text-primary)] outline-none placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
              {showSuggestions &&
              query.trim().length >= 2 &&
              suggestions.length > 0 ? (
                <ul className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-1 shadow-[var(--yh-shadow-card)]">
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          setShowSuggestions(false);
                          openAnime(item.slug);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm text-[var(--yh-text-primary)] transition-colors hover:bg-[var(--yh-bg-muted)]"
                      >
                        <span className="min-w-0 flex-1 truncate">
                          <HighlightedText text={item.title} query={query} />
                        </span>
                        {item.year ? (
                          <span className="shrink-0 text-[11px] text-[var(--yh-text-muted)]">
                            {item.year}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </form>
        </div>
      </section>

      <ContinueWatching onOpen={openEpisode} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex gap-1 overflow-x-auto rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-1"
          data-tour="anime-tabs"
        >
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() =>
                setParams({
                  tab: item.value === "ALL" ? null : item.value,
                  page: null,
                  view: null,
                })
              }
              aria-pressed={tab === item.value && !scheduleView && !favoritesView}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === item.value && !scheduleView && !favoritesView
                  ? "bg-[var(--yh-accent)] text-[var(--yh-accent-fg)]"
                  : "text-[var(--yh-text-secondary)] hover:bg-[var(--yh-bg-muted)] hover:text-[var(--yh-text-primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              setParams(
                scheduleView
                  ? { view: null }
                  : { view: "jadwal", tab: null, q: null, page: null, genre: null, type: null },
              )
            }
            aria-pressed={scheduleView}
            data-tour="anime-schedule"
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              scheduleView
                ? "bg-[var(--yh-accent)] text-[var(--yh-accent-fg)]"
                : "text-[var(--yh-text-secondary)] hover:bg-[var(--yh-bg-muted)] hover:text-[var(--yh-text-primary)]"
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            Jadwal Rilis
          </button>
          <button
            type="button"
            onClick={() =>
              setParams(
                favoritesView
                  ? { view: null }
                  : { view: "favorit", tab: null, q: null, page: null, genre: null, type: null },
              )
            }
            aria-pressed={favoritesView}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              favoritesView
                ? "bg-[var(--yh-accent)] text-[var(--yh-accent-fg)]"
                : "text-[var(--yh-text-secondary)] hover:bg-[var(--yh-bg-muted)] hover:text-[var(--yh-text-primary)]"
            }`}
          >
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            Favorit
          </button>
        </div>
      </div>

      {!scheduleView && !favoritesView && !q ? (
        <>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--yh-text-muted)]">
            Koleksi
          </span>
          {[
            {
              label: "Trending",
              active: sortFilter === "popular",
              apply: { sort: "popular", page: null },
            },
            {
              label: "Terbaru",
              active: sortFilter === "newest",
              apply: { sort: "newest", page: null },
            },
            {
              label: "Musim ini",
              active:
                seasonFilter === currentSeason && year === currentYear,
              apply: {
                season: currentSeason,
                year: String(currentYear),
                page: null,
              },
            },
            {
              label: "Segera Tayang",
              active: tab === "COMING_SOON",
              apply: { tab: "COMING_SOON", page: null },
            },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              aria-pressed={chip.active}
              onClick={() => setParams(chip.apply)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                chip.active
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent)] text-[var(--yh-accent-fg)]"
                  : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" data-tour="anime-filters">
          <select
            aria-label="Filter genre"
            value={genreFilter ?? ""}
            onChange={(event) =>
              setParams({ genre: event.target.value || null, page: null })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="">Semua genre</option>
            {GENRE_OPTIONS.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter tahun"
            value={year ?? ""}
            onChange={(event) =>
              setParams({ year: event.target.value || null, page: null })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="">Semua tahun</option>
            {YEAR_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter musim"
            value={seasonFilter ?? ""}
            onChange={(event) =>
              setParams({ season: event.target.value || null, page: null })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="">Semua musim</option>
            {SEASON_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter studio"
            value={studioFilter ?? ""}
            onChange={(event) =>
              setParams({ studio: event.target.value || null, page: null })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="">Semua studio</option>
            {studioOptions.map((studio) => (
              <option key={studio.name} value={studio.name}>
                {studio.name} ({studio.count})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter tipe"
            value={typeFilter ?? ""}
            onChange={(event) =>
              setParams({ type: event.target.value || null, page: null })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="">Semua tipe</option>
            {TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <select
            aria-label="Urutkan katalog"
            value={sortFilter}
            onChange={(event) =>
              setParams({
                sort: event.target.value === "random" ? null : event.target.value,
                page: null,
              })
            }
            className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] outline-none transition-colors focus:border-[var(--yh-accent)]"
          >
            <option value="random">Urutkan: Acak</option>
            <option value="popular">Urutkan: Populer</option>
            <option value="newest">Urutkan: Terbaru</option>
            <option value="title">Urutkan: Judul A–Z</option>
          </select>
        </div>
        </>
      ) : null}

      <ViewTransition
        key={
          favoritesView
            ? "favorit"
            : scheduleView
              ? "jadwal"
              : q
                ? `cari:${q}:${tab}`
                : `katalog:${tab}:${page}:${sortFilter}:${year ?? ""}:${typeFilter ?? ""}:${genreFilter ?? ""}:${seasonFilter ?? ""}:${studioFilter ?? ""}`
        }
        name="animehub-view"
        share="yh-view"
        enter="auto"
        default="none"
      >
      {favoritesView ? (
        <FavoritesView onSelect={openAnime} />
      ) : scheduleView ? (
        <ScheduleView
          onSelect={openAnime}
          initialDay={dayParam}
          onDayChange={(day) => setParams({ day: String(day) })}
        />
      ) : q ? (
        <SearchResults
          text={q}
          tab={tab}
          page={page}
          year={year}
          type={typeFilter}
          genre={genreFilter}
          onPageChange={changePage}
          onFilterChange={(filters) => {
            const updates: Record<string, string | null> = { page: null };
            if (filters.type !== undefined) updates.type = filters.type;
            if (filters.genre !== undefined) updates.genre = filters.genre;
            if (filters.year !== undefined) {
              updates.year = filters.year === "all" ? null : filters.year;
            }
            setParams(updates);
          }}
          onSelect={openAnime}
        />
      ) : (
        <CatalogPage
          tab={tab}
          page={page}
          sort={sortFilter}
          year={year}
          type={typeFilter}
          genre={genreFilter}
          season={seasonFilter}
          studio={studioFilter}
          onPageChange={changePage}
          onSelect={openAnime}
        />
      )}
      </ViewTransition>
      </div>
    </>
  );
}

export default function AnimeHubApp({ watchSlug }: { watchSlug?: string } = {}) {
  return (
    <Suspense fallback={null}>
      <AnimeHubContent watchSlug={watchSlug} />
    </Suspense>
  );
}
