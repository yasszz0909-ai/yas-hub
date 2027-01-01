"use client";

import { useEffect } from "react";
import { Check, Copy, ExternalLink, X } from "lucide-react";

export interface PreviewPrompt {
  title: string;
  category?: string;
  use?: string;
  prompt: string;
  sourceUrl?: string;
  sourceLabel?: string;
}

/**
 * Dialog pratinjau prompt: menampilkan teks lengkap, metadata, dan tombol salin.
 * Ditutup dengan tombol X, tombol Escape, atau klik latar.
 */
export function PromptPreviewDialog({
  item,
  copied = false,
  onClose,
  onCopy,
}: {
  item: PreviewPrompt | null;
  copied?: boolean;
  onClose: () => void;
  onCopy: (value: string) => void;
}) {
  useEffect(() => {
    if (!item) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previous;
    };
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Pratinjau prompt: ${item.title}`}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col gap-3 overflow-hidden rounded-t-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-xl sm:rounded-2xl sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--yh-text-primary)]">{item.title}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {item.category ? (
                <span className="inline-block rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--yh-text-muted)]">
                  {item.category}
                </span>
              ) : null}
              <span className="text-[11px] text-[var(--yh-text-muted)]">
                {item.prompt.length.toLocaleString("id-ID")} karakter
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau"
            className="rounded-full p-1.5 text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {item.use ? (
          <p className="text-xs leading-relaxed text-[var(--yh-text-secondary)]">{item.use}</p>
        ) : null}

        <pre className="min-h-24 flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3 text-xs leading-relaxed text-[var(--yh-text-primary)]">
          {item.prompt}
        </pre>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCopy(item.prompt)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--yh-btn-primary-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)] transition-opacity hover:opacity-90"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? "Tersalin" : "Salin prompt"}
          </button>
          {item.sourceUrl ? (
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              {item.sourceLabel ?? "Sumber"}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
