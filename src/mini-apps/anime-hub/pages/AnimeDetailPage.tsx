"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Clock,
  Heart,
  Play,
  Search,
  Star,
  Tv,
} from "lucide-react";
import { getPlayableEntry, isPlayable } from "../catalog/playable-catalog";
import { AnimeDetailSkeleton } from "../components/AnimeSkeleton";
import { useLibrary } from "../hooks/useLibrary";
import { fetchAnimeDetail } from "../services/metadata-service";
import type { Anime, AnimeDetail, PlayableAnime } from "../types";

interface AnimeDetailPageProps {
  anime: Anime;
  onBack: () => void;
  onWatch: (anime: AnimeDetail, playable?: PlayableAnime) => void;
  onSelectAnime: (anime: Anime) => void;
}

export default function AnimeDetailPage({
  anime,
  onBack,
  onWatch,
  onSelectAnime,
}: AnimeDetailPageProps) {
  const [detail, setDetail] = useState<AnimeDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const lib = useLibrary();

  useEffect(() => {
    let active = true;
    fetchAnimeDetail(anime.provider, anime.id)
      .then((result) => {
        if (!active) return;
        setDetail(result);
        setStatus("ready");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat detail anime.");
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [anime.id, anime.provider]);

  const current = detail ?? anime;
  const playable = getPlayableEntry(current.provider, current.id);
  const staticPlayable = Boolean(playable && isPlayable(playable));
  const dynamicPlayable = Boolean(current.playable ?? anime.playable);
  const verifiedPlayable = staticPlayable || dynamicPlayable;
  const canWatch = current.status !== "upcoming";
  const streamingLabel = verifiedPlayable
    ? "Streaming Tersedia"
    : canWatch
      ? "Sumber Sub Indo (otomatis)"
      : "Belum Tersedia";

  const sourceLabel = (provider: string): string => {
    switch (provider) {
      case "youtube": return "YouTube";
      case "dailymotion": return "Dailymotion";
      case "archive": return "Internet Archive";
      case "hls": return "HLS Stream";
      default: return provider;
    }
  };

  const inWatchlist = lib.isSaved("watchlist", current.id, current.provider);
  const inFavorites = lib.isSaved("favorites", current.id, current.provider);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali ke Jelajah
      </button>

      {current.bannerImage && (
        <div className="relative h-40 w-full overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] sm:h-52">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.bannerImage}
            alt={`Gambar sampul ${current.title}`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <div className="mx-auto w-full max-w-[220px]">
          {current.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.coverImage}
              alt={`Poster ${current.title}`}
              loading="lazy"
              className="aspect-[2/3] w-full rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] object-cover"
            />
          ) : (
            <div className="flex aspect-[2/3] w-full items-center justify-center rounded-[var(--yh-radius-card)] border border-dashed border-[var(--yh-border-strong)] text-[var(--yh-text-muted)]">
              <Tv className="h-10 w-10" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--yh-text-primary)] sm:text-2xl">
              {current.title}
            </h2>
            {current.titleEnglish && current.titleEnglish !== current.title && (
              <p className="text-sm text-[var(--yh-text-secondary)]">{current.titleEnglish}</p>
            )}
            {current.titleNative && (
              <p className="text-xs text-[var(--yh-text-muted)]">{current.titleNative}</p>
            )}
            {current.synonyms.length > 0 && (
              <p className="mt-1 text-xs text-[var(--yh-text-muted)]">
                Judul lain: {current.synonyms.slice(0, 4).join(", ")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-2.5 py-1 font-medium text-[var(--yh-accent-text)]">
              {current.status === "ongoing"
                ? "Sedang Tayang"
                : current.status === "completed"
                  ? "Selesai"
                  : current.status === "upcoming"
                    ? "Akan Datang"
                    : "Status tidak diketahui"}
            </span>
            {current.year && (
              <span className="inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2.5 py-1 text-[var(--yh-text-secondary)]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {current.year}
              </span>
            )}
            <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2.5 py-1 text-[var(--yh-text-secondary)]">
              {current.episodes ? `${current.episodes} episode` : "Jumlah episode belum diketahui"}
            </span>
            {current.score ? (
              <span className="inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] bg-amber-500/15 px-2.5 py-1 font-medium text-amber-800 dark:text-amber-200">
                <Star className="h-3 w-3" aria-hidden="true" />
                {Math.round(current.score)}/100
              </span>
            ) : null}
          </div>

          {current.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {current.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] px-2.5 py-0.5 text-xs text-[var(--yh-text-secondary)]"
                >
                  {genre}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void lib.toggle("watchlist", {
                  id: current.id,
                  provider: current.provider,
                  title: current.title,
                  coverImage: current.coverImage,
                })
              }
              disabled={lib.busy}
              aria-pressed={inWatchlist}
              className={`inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] disabled:opacity-60 ${
                inWatchlist
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)]"
              }`}
            >
              <Bookmark className="h-4 w-4" fill={inWatchlist ? "currentColor" : "none"} aria-hidden="true" />
              {inWatchlist ? "Di Watchlist" : "Tambahkan ke Watchlist"}
            </button>
            <button
              type="button"
              onClick={() =>
                void lib.toggle("favorites", {
                  id: current.id,
                  provider: current.provider,
                  title: current.title,
                  coverImage: current.coverImage,
                })
              }
              disabled={lib.busy}
              aria-pressed={inFavorites}
              className={`inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] disabled:opacity-60 ${
                inFavorites
                  ? "border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-primary)] hover:border-rose-500/60"
              }`}
            >
              <Heart className="h-4 w-4" fill={inFavorites ? "currentColor" : "none"} aria-hidden="true" />
              {inFavorites ? "Favorit" : "Favoritkan"}
            </button>
          </div>

          {lib.notice && (
            <p role="status" className="text-xs text-[var(--yh-text-secondary)]">
              {lib.notice}
            </p>
          )}
          {!lib.user && !lib.authLoading && (
            <p className="text-xs text-[var(--yh-text-muted)]">
              Masuk dengan Google untuk menyimpan Watchlist, Favorit, dan riwayat tontonan ke akun
              Yas-Hub.
            </p>
          )}
        </div>
      </div>

      {/* Synopsis */}
      <section aria-labelledby="anime-synopsis-heading" className="space-y-2">
        <h3 id="anime-synopsis-heading" className="text-base font-semibold text-[var(--yh-text-primary)]">
          Sinopsis
        </h3>
        <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--yh-text-secondary)]">
          {current.synopsis || "Sinopsis belum tersedia untuk judul ini."}
        </p>
      </section>

      {/* Streaming source */}
      <section
        aria-labelledby="anime-streaming-heading"
        className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
      >
        <h3 id="anime-streaming-heading" className="mb-2 text-base font-semibold text-[var(--yh-text-primary)]">
          Sumber Streaming Resmi
        </h3>
        <span
          className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-pill)] px-3 py-1 text-xs font-semibold ${
            verifiedPlayable
              ? "bg-emerald-600 text-white"
              : "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]"
          }`}
        >
          {streamingLabel}
        </span>

        {staticPlayable && playable ? (
          <div className="mt-4 space-y-3">
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-xs text-[var(--yh-text-muted)]">Sumber Streaming Tersedia</dt>
                <dd className="text-[var(--yh-text-primary)] flex flex-wrap gap-2">
                  {playable.sources.map((src, i) => (
                    <span
                      key={i}
                      className={`inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] px-2 py-0.5 text-[10px] font-semibold ${
                        src.embeddingStatus === "allowed"
                          ? "bg-emerald-600/15 text-emerald-800 dark:text-emerald-200"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-200"
                      }`}
                    >
                      {sourceLabel(src.provider)} {i + 1}
                      {src.embeddingStatus === "allowed" && (
                        <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                      )}
                    </span>
                  ))}
                </dd>
              </div>
              {playable.sources.map((src, i) => (
                <>
                  <div key={i} className="sm:col-span-2 border-t border-[var(--yh-border-surface)] pt-2">
                    <dt className="text-xs text-[var(--yh-text-muted)]">Sumber {i + 1}</dt>
                    <dd className="text-[var(--yh-text-primary)]">{src.label}</dd>
                  </div>
                  <div key={`lang-${i}`} className="sm:col-span-2">
                    <dt className="text-xs text-[var(--yh-text-muted)]">Bahasa</dt>
                    <dd className="text-[var(--yh-text-primary)]">
                      {(src as any).language === "id" ? "Indonesia" : (src as any).language || "Tidak diketahui"}
                    </dd>
                  </div>
                  <div key={`region-${i}`} className="sm:col-span-2">
                    <dt className="text-xs text-[var(--yh-text-muted)]">Wilayah</dt>
                    <dd className="text-[var(--yh-text-primary)]">
                      {src.regionAvailability && src.regionAvailability.length > 0
                        ? src.regionAvailability.join(", ")
                        : "Tidak dibatasi"}
                    </dd>
                  </div>
                  <div key={`embed-${i}`} className="sm:col-span-2">
                    <dt className="text-xs text-[var(--yh-text-muted)]">Status Embed</dt>
                    <dd className="text-[var(--yh-text-primary)]">
                      {src.embeddingStatus === "allowed" ? "Diizinkan" : src.embeddingStatus}
                    </dd>
                  </div>
                  <div key={`license-${i}`} className="sm:col-span-2">
                    <dt className="text-xs text-[var(--yh-text-muted)]">Lisensi</dt>
                    <dd className="text-[var(--yh-text-primary)]">
                      {src.licenseVerification === "verified" ? "Terverifikasi" : "Belum diverifikasi"}
                    </dd>
                  </div>
                  {src.sourceUrl && (
                    <div key={`url-${i}`} className="sm:col-span-2">
                      <dt className="text-xs text-[var(--yh-text-muted)]">Tautan Sumber</dt>
                      <dd className="text-[var(--yh-text-primary)]">
                        <a
                          href={src.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-[var(--yh-accent-text)] hover:underline break-all"
                        >
                          Buka sumber asli
                        </a>
                      </dd>
                    </div>
                  )}
                </>
              ))}
              <div className="sm:col-span-2">
                <dt className="text-xs text-[var(--yh-text-muted)]">Sumber Default</dt>
                <dd className="text-[var(--yh-text-primary)]">
                  {sourceLabel(
                    playable.sources[playable.defaultSourceIndex ?? 0]?.provider ?? "tidak diketahui"
                  )}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[var(--yh-text-muted)]">
              Pilih sumber di pemutar video di halaman tonton. Sumber dengan lingkaran hijau
              dapat diputar langsung di dalam website.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => detail && onWatch(detail, playable)}
                disabled={!detail}
                className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:opacity-60"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Tonton Sekarang
              </button>
            </div>
          </div>
        ) : dynamicPlayable ? (
          <div className="mt-3 space-y-2">
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Judul ini tersedia di sumber Sub Indo (Otakudesu, Samehadaku, Nimegami). AnimeHub
              akan mencari episode dan tautan video otomatis saat Anda menekan Tonton.
            </p>
            <button
              type="button"
              onClick={() => detail && onWatch(detail, playable)}
              disabled={!detail}
              className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:opacity-60"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Tonton Sekarang
            </button>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            <p className="text-sm text-[var(--yh-text-secondary)]">
              {canWatch
                ? "Sumber streaming resmi belum tersedia untuk judul ini. AnimeHub akan mencari sumber Sub Indo otomatis saat Anda menekan Tonton."
                : "Anime ini belum dirilis, jadi belum ada episode yang bisa ditonton."}
            </p>
            {canWatch && (
              <button
                type="button"
                onClick={() => detail && onWatch(detail, playable)}
                disabled={!detail}
                className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:opacity-60"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Tonton Sekarang
              </button>
            )}
            <div>
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(current.title + " anime sub indo")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-medium text-[var(--yh-accent-text)] hover:bg-[var(--yh-bg-muted)]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Cari di YouTube
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Detail loading / error */}
      {status === "loading" && <AnimeDetailSkeleton />}
      {status === "error" && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          {error} Menampilkan data dasar dari kartu katalog.
        </div>
      )}

      {/* Related titles */}
      {detail && detail.related.length > 0 && (
        <section aria-labelledby="anime-related-heading" className="space-y-3">
          <h3 id="anime-related-heading" className="text-base font-semibold text-[var(--yh-text-primary)]">
            Rekomendasi Terkait
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {detail.related.map((rel) => (
              <button
                key={`${rel.provider}:${rel.id}`}
                type="button"
                onClick={() =>
                  onSelectAnime({
                    id: rel.id,
                    provider: rel.provider,
                    title: rel.title,
                    synonyms: [],
                    coverImage: rel.coverImage,
                    genres: [],
                    status: "unknown",
                  })
                }
                className="overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-left transition-colors hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
              >
                {rel.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={rel.coverImage}
                    alt={`Poster ${rel.title}`}
                    loading="lazy"
                    className="aspect-[2/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[2/3] w-full items-center justify-center bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]">
                    <Tv className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
                <span className="line-clamp-2 block p-2.5 text-sm font-medium text-[var(--yh-text-primary)]">
                  {rel.title}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
