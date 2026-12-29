"use client";

import {
  AlertTriangle,
  Check,
  ClipboardPaste,
  Download,
  History,
  Image as ImageIcon,
  Link2,
  Loader2,
  Music2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Video,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import type {
  EsLoaderMedia,
  EsLoaderOption,
} from "@/lib/esloader/resolve";

const HISTORY_KEY = "esloader:history";
const LAST_URL_KEY = "esloader:last-url";

type HistoryItem = {
  id: string;
  title: string;
  platform: EsLoaderMedia["platform"];
  optionLabel: string;
  format: string;
  url: string;
  at: number;
};

function platformLabel(platform: EsLoaderMedia["platform"]): string {
  return platform === "tiktok" ? "TikTok" : "Instagram";
}

function formatBytes(value?: number | null): string | null {
  if (typeof value !== "number" || value <= 0) return null;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(seconds: number | null): string | null {
  if (seconds == null || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatDate(at: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(at));
}

export default function EsLoaderApp() {
  const [url, setUrl] = useState("");
  const [media, setMedia] = useState<EsLoaderMedia | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [watermark, setWatermark] = useState(false);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [copied, setCopied] = useState(false);
  const pasteTimer = useRef<number | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw) as HistoryItem[]);
      const last = window.localStorage.getItem(LAST_URL_KEY);
      if (last) setUrl(last);
    } catch {
      // abaikan data localStorage yang rusak
    }
    return () => {
      if (pasteTimer.current) window.clearTimeout(pasteTimer.current);
    };
  }, []);

  const videoOptions = useMemo(
    () => media?.options.filter((option) => option.kind === "video") ?? [],
    [media],
  );
  const hasWatermarkOption = useMemo(
    () => videoOptions.some((option) => option.watermark),
    [videoOptions],
  );
  const visibleVideos = useMemo(
    () =>
      hasWatermarkOption
        ? videoOptions.filter((option) => option.watermark === watermark)
        : videoOptions,
    [videoOptions, hasWatermarkOption, watermark],
  );
  const images = useMemo(
    () => media?.options.filter((option) => option.kind === "image") ?? [],
    [media],
  );
  const audio = useMemo(
    () => media?.options.filter((option) => option.kind === "audio") ?? [],
    [media],
  );

  const selectedVideo =
    visibleVideos.find((option) => option.id === selectedVideoId) ??
    visibleVideos[0] ??
    null;

  const persistHistory = (next: HistoryItem[]) => {
    setHistory(next);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // penyimpanan penuh/privat: abaikan
    }
  };

  const recordDownload = (option: EsLoaderOption) => {
    if (!media) return;
    const item: HistoryItem = {
      id: `${media.id}:${option.id}`,
      title: media.title || media.sourceUrl,
      platform: media.platform,
      optionLabel: option.label,
      format: option.format,
      url: option.url,
      at: Date.now(),
    };
    const next = [item, ...history.filter((entry) => entry.id !== item.id)].slice(0, 12);
    persistHistory(next);
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setUrl(text.trim());
      setCopied(true);
      if (pasteTimer.current) window.clearTimeout(pasteTimer.current);
      pasteTimer.current = window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Tidak dapat membaca clipboard. Tempel tautan secara manual.");
    }
  };

  const resolve = async (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Tempel tautan TikTok atau Instagram terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError(null);
    setMedia(null);
    setSelectedVideoId(null);

    try {
      const response = await fetch("/api/esloader/resolve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await response.json()) as {
        media?: EsLoaderMedia;
        error?: string;
      };
      if (!response.ok || !data.media) {
        setError(data.error ?? "Gagal membaca tautan. Coba lagi.");
        return;
      }
      setMedia(data.media);
      setWatermark(false);
      setSelectedVideoId(null);
      try {
        window.localStorage.setItem(LAST_URL_KEY, trimmed);
      } catch {
        // abaikan
      }
    } catch {
      setError("Tidak dapat menghubungi server ESLoader. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const downloadButtonClass =
    "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--yh-accent)] px-4 py-2 text-xs font-semibold text-[var(--yh-accent-fg)] transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50";
  const secondaryButtonClass =
    "inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[var(--yh-accent-soft)] blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--yh-text-secondary)]">
            <Download className="h-3.5 w-3.5 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Media Loader
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-[var(--yh-text-primary)] sm:text-4xl">
            ESLoader
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--yh-text-secondary)]">
            Tempel tautan TikTok atau Instagram, lihat metadatanya, pilih kualitas, atur
            watermark, lalu unduh foto atau video. Hanya gunakan untuk konten yang kamu
            berhak simpan.
          </p>

          <form onSubmit={resolve} className="mt-5 flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Link2
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
                aria-hidden="true"
              />
              <input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                type="url"
                inputMode="url"
                placeholder="https://www.tiktok.com/@user/video/..."
                aria-label="Tautan TikTok atau Instagram"
                className="w-full rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] py-2.5 pl-10 pr-4 text-sm text-[var(--yh-text-primary)] outline-none placeholder:text-[var(--yh-text-muted)] focus:border-[var(--yh-accent)]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void pasteFromClipboard()}
                className={secondaryButtonClass}
              >
                {copied ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                )}
                Tempel
              </button>
              <button
                type="submit"
                disabled={loading}
                className={downloadButtonClass}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                )}
                {loading ? "Membaca..." : "Ambil media"}
              </button>
            </div>
          </form>
        </div>
      </section>

      {error ? (
        <div className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6">
          <div className="h-4 w-1/3 animate-pulse rounded-full bg-[var(--yh-bg-muted)]" />
          <div className="mt-3 h-3 w-2/3 animate-pulse rounded-full bg-[var(--yh-bg-muted)]" />
          <div className="mt-6 h-32 w-full animate-pulse rounded-2xl bg-[var(--yh-bg-muted)]" />
        </div>
      ) : null}

      {media ? (
        <section className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] sm:p-6">
          <div className="flex flex-wrap items-start gap-4">
            {media.thumbnail ? (
              <img
                src={media.thumbnail}
                alt={media.title || "Pratinjau media"}
                className="h-36 w-28 shrink-0 rounded-2xl border border-[var(--yh-border-surface)] object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex h-36 w-28 shrink-0 items-center justify-center rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]">
                <ImageIcon className="h-6 w-6" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <span className="rounded-full bg-[var(--yh-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--yh-accent-text)]">
                {platformLabel(media.platform)}
              </span>
              <h2 className="mt-2 line-clamp-2 text-base font-bold text-[var(--yh-text-primary)]">
                {media.title || "Tanpa judul"}
              </h2>
              <p className="mt-1 text-xs text-[var(--yh-text-secondary)]">
                {media.author || "Pembuat tidak diketahui"}
                {formatDuration(media.durationSeconds)
                  ? ` · ${formatDuration(media.durationSeconds)}`
                  : ""}
              </p>
              {media.stats ? (
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--yh-text-muted)]">
                  {typeof media.stats.plays === "number" ? (
                    <span>{media.stats.plays.toLocaleString("id-ID")} tayangan</span>
                  ) : null}
                  {typeof media.stats.likes === "number" ? (
                    <span>{media.stats.likes.toLocaleString("id-ID")} suka</span>
                  ) : null}
                  {typeof media.stats.comments === "number" ? (
                    <span>{media.stats.comments.toLocaleString("id-ID")} komentar</span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {videoOptions.length > 0 ? (
            <div className="mt-5 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--yh-text-primary)]">
                  <Video className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
                  Video
                </h3>
                {hasWatermarkOption ? (
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--yh-text-secondary)]">
                    <input
                      type="checkbox"
                      checked={watermark}
                      onChange={(event) => {
                        setWatermark(event.target.checked);
                        setSelectedVideoId(null);
                      }}
                      className="h-4 w-4 accent-[var(--yh-accent)]"
                    />
                    Tampilkan versi ber-watermark
                  </label>
                ) : null}
              </div>

              {visibleVideos.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--yh-text-muted)]">
                  Tidak ada versi {watermark ? "ber-watermark" : "tanpa watermark"} untuk konten ini.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {visibleVideos.map((option, index) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setSelectedVideoId(option.id)}
                      aria-pressed={(selectedVideo?.id ?? visibleVideos[0]?.id) === option.id}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        (selectedVideo?.id ?? visibleVideos[0]?.id) === option.id
                          ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                          : "border-[var(--yh-border-surface)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                      }`}
                    >
                      {option.quality || `Pilihan ${index + 1}`}
                      {formatBytes(option.sizeBytes) ? ` · ${formatBytes(option.sizeBytes)}` : ""}
                    </button>
                  ))}
                </div>
              )}

              {selectedVideo ? (
                <a
                  href={selectedVideo.url}
                  download
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => recordDownload(selectedVideo)}
                  className={`mt-4 ${downloadButtonClass}`}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Unduh video {selectedVideo.quality}
                </a>
              ) : null}
            </div>
          ) : null}

          {images.length > 0 ? (
            <div className="mt-4 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-4">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--yh-text-primary)]">
                <ImageIcon className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
                Foto ({images.length})
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {images.map((option) => (
                  <a
                    key={option.id}
                    href={option.url}
                    download
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => recordDownload(option)}
                    className={secondaryButtonClass}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {option.label}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          {audio.length > 0 ? (
            <div className="mt-4 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-4">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--yh-text-primary)]">
                <Music2 className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
                Audio
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {audio.map((option) => (
                  <a
                    key={option.id}
                    href={option.url}
                    download
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => recordDownload(option)}
                    className={secondaryButtonClass}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Unduh audio ({option.format})
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--yh-text-primary)]">
            <History className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Riwayat unduhan
          </h2>
          {history.length > 0 ? (
            <button
              type="button"
              onClick={() => persistHistory([])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--yh-text-muted)] hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Bersihkan
            </button>
          ) : null}
        </div>

        {history.length === 0 ? (
          <p className="mt-3 text-xs text-[var(--yh-text-muted)]">
            Belum ada unduhan. Riwayat disimpan hanya di perangkat ini.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {history.map((item) => (
              <li
                key={`${item.id}-${item.at}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--yh-text-primary)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--yh-text-muted)]">
                    {platformLabel(item.platform)} · {item.optionLabel} · {formatDate(item.at)}
                  </p>
                </div>
                <a
                  href={item.url}
                  download
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-full border border-[var(--yh-border-surface)] p-1.5 text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-text-primary)]"
                  aria-label={`Unduh lagi ${item.title}`}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex items-start gap-3 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 text-xs leading-relaxed text-[var(--yh-text-secondary)]">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yh-accent-text)]"
          aria-hidden="true"
        />
        <p>
          ESLoader hanya untuk konten yang kamu berhak simpan. Menghapus watermark tidak
          diperbolehkan untuk konten berhak cipta tanpa izin pemiliknya. Kamu bertanggung
          jawab atas penggunaan hasil unduhan.
        </p>
      </section>
    </div>
  );
}
