"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CloudDownload,
  Heart,
  LogIn,
  Play,
  Star,
  Trash2,
} from "lucide-react";
import {
  fetchLibrary,
  importLibrary,
  removeLibraryEntry,
  saveLibraryEntry,
  type LibraryImportItem,
  type LibraryPatch,
} from "../api";
import {
  getBookmarks,
  getHistory,
} from "../bookmarks";
import type {
  LibraryEntry,
  LibraryStatus,
} from "../types";
import { useAsyncResource } from "../useAsyncResource";
import AnimeHubNav from "./AnimeHubNav";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "./Feedback";

const STATUS_LABELS: Record<LibraryStatus, string> = {
  watching: "Sedang Ditonton",
  completed: "Selesai",
  plan_to_watch: "Rencana",
  dropped: "Ditunda",
};

type FilterKey = "all" | "favorite" | LibraryStatus;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "watching", label: "Sedang Ditonton" },
  { key: "plan_to_watch", label: "Rencana" },
  { key: "completed", label: "Selesai" },
  { key: "dropped", label: "Ditunda" },
  { key: "favorite", label: "Favorit" },
];

function toLocalImportItems(): LibraryImportItem[] {
  const items = new Map<number, LibraryImportItem>();
  for (const history of getHistory()) {
    items.set(history.malId, {
      malId: history.malId,
      status: "watching",
      currentEpisode: history.episode,
    });
  }
  for (const bookmark of getBookmarks()) {
    if (!items.has(bookmark.malId)) {
      items.set(bookmark.malId, {
        malId: bookmark.malId,
        status: "plan_to_watch",
        currentEpisode: 0,
      });
    }
  }
  return Array.from(items.values()).slice(0, 80);
}

export default function LibraryView() {
  const { data, loading, error, reload, update } = useAsyncResource(
    fetchLibrary,
    "Gagal memuat pustaka anime."
  );
  const [filter, setFilter] = useState<FilterKey>("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [localCount, setLocalCount] = useState(0);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLocalCount(toLocalImportItems().length);
    });
    return () => {
      active = false;
    };
  }, []);

  const entries = data?.data ?? [];
  const counts = useMemo(() => {
    const result: Record<FilterKey, number> = {
      all: entries.length,
      favorite: 0,
      watching: 0,
      completed: 0,
      dropped: 0,
      plan_to_watch: 0,
    };
    for (const entry of entries) {
      if (entry.isFavorite) result.favorite += 1;
      result[entry.status] += 1;
    }
    return result;
  }, [entries]);

  const visibleEntries = useMemo(() => {
    if (filter === "all") return entries;
    if (filter === "favorite") return entries.filter((entry) => entry.isFavorite);
    return entries.filter((entry) => entry.status === filter);
  }, [entries, filter]);

  const applyPatch = useCallback(
    async (malId: number, patch: LibraryPatch) => {
      setBusyId(malId);
      setActionError(null);
      try {
        await saveLibraryEntry(malId, patch);
        update((current) => {
          if (!current) return current;
          return {
            ...current,
            data: current.data.map((entry) =>
              entry.malId === malId
                ? {
                    ...entry,
                    ...(patch.status !== undefined ? { status: patch.status } : {}),
                    ...(patch.currentEpisode !== undefined
                      ? { currentEpisode: patch.currentEpisode }
                      : {}),
                    ...(patch.score !== undefined ? { score: patch.score } : {}),
                    ...(patch.isFavorite !== undefined
                      ? { isFavorite: patch.isFavorite }
                      : {}),
                    updatedAt: new Date().toISOString(),
                  }
                : entry
            ),
          };
        });
      } catch (cause) {
        setActionError(
          cause instanceof Error ? cause.message : "Gagal memperbarui pustaka."
        );
        reload();
      } finally {
        setBusyId(null);
      }
    },
    [reload, update]
  );

  const handleRemove = useCallback(
    async (entry: LibraryEntry) => {
      setBusyId(entry.malId);
      setActionError(null);
      try {
        await removeLibraryEntry(entry.malId);
        update((current) =>
          current
            ? {
                ...current,
                data: current.data.filter((item) => item.malId !== entry.malId),
              }
            : current
        );
      } catch (cause) {
        setActionError(
          cause instanceof Error ? cause.message : "Gagal menghapus dari pustaka."
        );
      } finally {
        setBusyId(null);
      }
    },
    [update]
  );

  const handleImport = useCallback(async () => {
    const items = toLocalImportItems();
    if (items.length === 0) return;
    setImporting(true);
    setActionError(null);
    setImportedCount(null);
    try {
      await importLibrary(items);
      setImportedCount(items.length);
      reload();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Gagal mengimpor riwayat lokal."
      );
    } finally {
      setImporting(false);
    }
  }, [reload]);

  return (
    <div className="space-y-6">
      <AnimeHubNav />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="ah-section-kicker">
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            Pustaka pribadi
          </span>
          <h1 className="ah-section-heading">Pustaka Anime</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--yh-text-secondary)]">
            Simpan progres tontonan, beri favorit, dan catat skor pribadimu.
            Pustaka awan tersedia setelah masuk.
          </p>
        </div>

        {data?.authenticated && localCount > 0 && (
          <button
            type="button"
            onClick={handleImport}
            disabled={importing}
            className="ah-btn ah-btn-secondary"
          >
            <CloudDownload className="h-4 w-4" aria-hidden="true" />
            {importing ? "Mengimpor..." : `Impor ${localCount} item lokal`}
          </button>
        )}
      </header>

      {importedCount !== null && (
        <p className="ah-state" role="status">
          Riwayat lokal berhasil diproses. Item yang sudah ada di pustaka awan
          tidak ditimpa.
        </p>
      )}
      {actionError && <ErrorBlock message={actionError} />}

      {loading && <LoadingBlock label="Memuat pustaka..." />}
      {!loading && error && <ErrorBlock message={error} onRetry={reload} />}

      {!loading && !error && data && !data.authenticated && (
        <section className="ah-panel space-y-4 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
            <LogIn className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold text-[var(--yh-text-primary)]">
              Masuk untuk memakai Pustaka
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-[var(--yh-text-secondary)]">
              Riwayat lokal di perangkat ini tetap berjalan. Setelah masuk, kamu
              bisa mencadangkannya ke pustaka awan dan melanjutkan di perangkat
              lain.
            </p>
          </div>
          {localCount > 0 && (
            <p className="text-xs text-[var(--yh-text-muted)]">
              Ada {localCount} item lokal siap diimporkan setelah masuk.
            </p>
          )}
          <Link
            href={`/login?next=${encodeURIComponent("/apps/anime-hub/pustaka")}`}
            className="ah-btn ah-btn-primary"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Masuk
          </Link>
        </section>
      )}

      {!loading && !error && data?.authenticated && !data.schemaReady && (
        <section className="ah-panel">
          <h2 className="font-semibold text-[var(--yh-text-primary)]">
            Pustaka belum siap
          </h2>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            {data.message ||
              "Jalankan migrasi terbaru agar pustaka awan bisa digunakan."}
          </p>
        </section>
      )}

      {!loading && !error && data?.authenticated && data.schemaReady && (
        <>
          <div className="ah-tab-list" role="tablist" aria-label="Filter pustaka">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                className="ah-tab"
                onClick={() => setFilter(item.key)}
              >
                {item.label}
                <span className="ml-1.5 text-[0.7rem] opacity-70">
                  {counts[item.key]}
                </span>
              </button>
            ))}
          </div>

          {entries.length === 0 ? (
            <div className="ah-state flex-col gap-3 text-center">
              <span>Pustaka masih kosong. Tambahkan anime dari halaman detail.</span>
              {localCount > 0 && (
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={importing}
                  className="ah-btn ah-btn-primary"
                >
                  <CloudDownload className="h-4 w-4" aria-hidden="true" />
                  {importing ? "Mengimpor..." : "Impor riwayat lokal"}
                </button>
              )}
            </div>
          ) : visibleEntries.length === 0 ? (
            <EmptyBlock message="Belum ada anime pada filter ini." />
          ) : (
            <div className="ah-library-list">
              {visibleEntries.map((entry) => {
                const anime = entry.anime;
                if (!anime) return null;
                const title = anime.titleIndonesian || anime.titleEnglish || anime.titleRomaji;
                const nextEpisode = Math.max(
                  entry.currentEpisode || 0,
                  1
                );
                const isBusy = busyId === entry.malId;

                return (
                  <article key={entry.malId} className="ah-panel ah-library-item">
                    <Link
                      href={`/apps/anime-hub/${entry.malId}`}
                      className="ah-library-poster"
                      aria-label={`Lihat detail ${title}`}
                    >
                      {anime.posterUrl ? (
                        <img
                          src={anime.posterUrl}
                          alt={title}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span>Tanpa poster</span>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={`/apps/anime-hub/${entry.malId}`}
                            className="block truncate font-semibold text-[var(--yh-text-primary)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
                          >
                            {title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[var(--yh-text-muted)]">
                            {entry.currentEpisode > 0
                              ? `Episode ${entry.currentEpisode}`
                              : "Belum dimulai"}
                            {anime.episodes
                              ? ` dari ${anime.episodes}`
                              : ""}
                            {anime.year ? ` · ${anime.year}` : ""}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            applyPatch(entry.malId, {
                              isFavorite: !entry.isFavorite,
                            })
                          }
                          disabled={isBusy}
                          aria-label={
                            entry.isFavorite
                              ? `Hapus ${title} dari favorit`
                              : `Jadikan ${title} favorit`
                          }
                          aria-pressed={entry.isFavorite}
                          className="ah-library-icon-button"
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              entry.isFavorite ? "fill-current text-rose-400" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-[var(--yh-text-secondary)]">
                          <span className="sr-only">Status tontonan {title}</span>
                          <select
                            value={entry.status}
                            onChange={(event) =>
                              applyPatch(entry.malId, {
                                status: event.target.value as LibraryStatus,
                              })
                            }
                            disabled={isBusy}
                            className="ah-field ah-library-select"
                          >
                            {(Object.keys(STATUS_LABELS) as LibraryStatus[]).map(
                              (status) => (
                                <option key={status} value={status}>
                                  {STATUS_LABELS[status]}
                                </option>
                              )
                            )}
                          </select>
                        </label>

                        <label className="flex items-center gap-1.5 text-xs text-[var(--yh-text-secondary)]">
                          <Star className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                          <span className="sr-only">Skor pribadi {title}</span>
                          <select
                            value={entry.score ?? ""}
                            onChange={(event) =>
                              applyPatch(entry.malId, {
                                score:
                                  event.target.value === ""
                                    ? null
                                    : Number(event.target.value),
                              })
                            }
                            disabled={isBusy}
                            className="ah-field ah-library-score"
                            aria-label={`Skor pribadi ${title}`}
                          >
                            <option value="">—</option>
                            {Array.from({ length: 11 }, (_, score) => (
                              <option key={score} value={score}>
                                {score}
                              </option>
                            ))}
                          </select>
                        </label>

                        <Link
                          href={`/apps/anime-hub/${entry.malId}/episode/${nextEpisode}`}
                          className="ah-btn ah-btn-secondary !px-3 !py-1.5 !text-xs"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          {entry.currentEpisode > 0
                            ? `Lanjut ep. ${nextEpisode}`
                            : "Mulai"}
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleRemove(entry)}
                          disabled={isBusy}
                          aria-label={`Hapus ${title} dari pustaka`}
                          className="ah-library-remove"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
