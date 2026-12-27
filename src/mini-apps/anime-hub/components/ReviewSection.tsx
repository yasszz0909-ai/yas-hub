"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { LogIn, MessageSquare, Star, Trash2 } from "lucide-react";
import {
  fetchReviews,
  removeReview,
  saveReview,
} from "../api";
import { useAsyncResource } from "../useAsyncResource";
import { ErrorBlock, LoadingBlock } from "./Feedback";

const DATE_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : DATE_FORMATTER.format(date);
}

export default function ReviewSection({ malId }: { malId: number }) {
  const loadReviews = useCallback(() => fetchReviews(malId), [malId]);
  const { data, loading, error, reload } = useAsyncResource(
    loadReviews,
    "Gagal memuat ulasan anime."
  );

  const [rating, setRating] = useState(8);
  const [body, setBody] = useState("");
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  useEffect(() => {
    const own = data?.data.find((review) => review.isOwn);
    if (!own) return;
    Promise.resolve().then(() => {
      setRating(own.rating);
      setBody(own.body);
      setIsSpoiler(own.isSpoiler);
    });
  }, [data]);

  const toggleReveal = (id: string) => {
    setRevealed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      await saveReview(malId, { rating, body: body.trim(), isSpoiler });
      setSuccessMessage("Ulasanmu tersimpan.");
      reload();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Gagal menyimpan ulasan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    setActionError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      await removeReview(malId);
      setBody("");
      setRating(8);
      setIsSpoiler(false);
      setSuccessMessage("Ulasanmu dihapus.");
      reload();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Gagal menghapus ulasan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const reviews = data?.data ?? [];
  const summary = data?.summary ?? { count: 0, average: null };

  return (
    <section className="ah-panel space-y-4" aria-labelledby="anime-review-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="ah-section-kicker">Komunitas</p>
          <h3 id="anime-review-heading" className="ah-panel-title mt-1">
            Ulasan Penonton
          </h3>
        </div>
        {summary.count > 0 && (
          <p className="flex items-center gap-1.5 text-sm text-[var(--yh-text-secondary)]">
            <Star className="h-4 w-4 fill-current text-amber-400" aria-hidden="true" />
            {summary.average !== null ? summary.average.toFixed(1) : "—"}
            <span className="text-[var(--yh-text-muted)]">
              dari {summary.count} ulasan
            </span>
          </p>
        )}
      </div>

      {loading && <LoadingBlock label="Memuat ulasan..." />}
      {!loading && error && <ErrorBlock message={error} onRetry={reload} />}

      {!loading && !error && data && !data.schemaReady && (
        <p className="text-sm text-[var(--yh-text-secondary)]">
          Fitur ulasan belum tersedia. Jalankan migrasi terbaru.
        </p>
      )}

      {!loading && !error && data?.schemaReady && (
        <>
          {!data.authenticated ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)] p-3">
              <p className="text-sm text-[var(--yh-text-secondary)]">
                Masuk untuk menulis rating dan ulasan.
              </p>
              <Link
                href={`/login?next=${encodeURIComponent(`/apps/anime-hub/${malId}`)}`}
                className="ah-btn ah-btn-secondary"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Masuk
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
                  Rating
                  <select
                    value={rating}
                    onChange={(event) => setRating(Number(event.target.value))}
                    className="ah-field px-2"
                    aria-label="Rating ulasan"
                  >
                    {Array.from({ length: 10 }, (_, index) => index + 1).map(
                      (value) => (
                        <option key={value} value={value}>
                          {value} / 10
                        </option>
                      )
                    )}
                  </select>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--yh-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={isSpoiler}
                    onChange={(event) => setIsSpoiler(event.target.checked)}
                    className="accent-[var(--yh-accent)]"
                  />
                  Sembunyikan sebagai spoiler
                </label>
              </div>
              <label className="block">
                <span className="sr-only">Isi ulasan</span>
                <textarea
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  maxLength={1000}
                  rows={4}
                  placeholder={
                    data.hasReviewed
                      ? "Perbarui ulasanmu..."
                      : "Apa yang membuat anime ini menarik?"
                  }
                  className="ah-field w-full px-3 py-2"
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--yh-text-muted)]">
                  {body.length}/1000 karakter · tanpa konten eksplisit
                </span>
                <div className="flex gap-2">
                  {data.hasReviewed && (
                    <button
                      type="button"
                      onClick={() => void remove()}
                      disabled={submitting}
                      className="ah-btn ah-btn-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="ah-btn ah-btn-primary"
                  >
                    {submitting
                      ? "Menyimpan..."
                      : data.hasReviewed
                        ? "Perbarui Ulasan"
                        : "Kirim Ulasan"}
                  </button>
                </div>
              </div>
            </form>
          )}

          {actionError && <ErrorBlock message={actionError} />}
          {successMessage && (
            <p className="text-sm text-[var(--yh-accent-text)]" role="status">
              {successMessage}
            </p>
          )}

          {reviews.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-[var(--yh-text-muted)]">
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Belum ada ulasan. Jadilah yang pertama.
            </p>
          ) : (
            <ul className="ah-review-list">
              {reviews.map((review) => {
                const hidden = review.isSpoiler && !revealed.has(review.id);
                return (
                  <li key={review.id} className="ah-review-item">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--yh-text-primary)]">
                          {review.displayName}
                        </span>
                        {review.isOwn && (
                          <span className="ah-chip">Ulasanmu</span>
                        )}
                      </div>
                      <span
                        className="flex items-center gap-1 text-xs text-[var(--yh-text-muted)]"
                        aria-label={`Rating ${review.rating} dari 10`}
                      >
                        <Star
                          className="h-3.5 w-3.5 fill-current text-amber-400"
                          aria-hidden="true"
                        />
                        {review.rating}/10 · {formatDate(review.updatedAt)}
                      </span>
                    </div>

                    {hidden ? (
                      <div className="mt-2 flex items-center justify-between gap-3 rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)] p-2.5">
                        <p className="text-sm text-[var(--yh-text-muted)]">
                          Ulasan ini mengandung spoiler.
                        </p>
                        <button
                          type="button"
                          onClick={() => toggleReveal(review.id)}
                          className="ah-btn ah-btn-soft !px-3 !py-1.5 !text-xs"
                        >
                          Tampilkan
                        </button>
                      </div>
                    ) : (
                      <>
                        {review.body ? (
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--yh-text-secondary)]">
                            {review.body}
                          </p>
                        ) : (
                          <p className="mt-2 text-sm italic text-[var(--yh-text-muted)]">
                            Hanya memberi rating.
                          </p>
                        )}
                        {review.isSpoiler && (
                          <button
                            type="button"
                            onClick={() => toggleReveal(review.id)}
                            className="mt-2 text-xs text-[var(--yh-text-muted)] underline underline-offset-2"
                          >
                            Sembunyikan spoiler
                          </button>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
