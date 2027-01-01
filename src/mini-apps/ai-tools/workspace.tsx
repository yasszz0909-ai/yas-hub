"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Copy, Trash2, X } from "lucide-react";
import type { HistoryItem } from "./prompt-tools";

const overlayClass =
  "fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center";

const panelClass =
  "flex max-h-[85vh] w-full max-w-2xl flex-col gap-3 overflow-y-auto rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-xl";

function Shell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={overlayClass} role="dialog" aria-modal="true" aria-label={title}>
      <div className={panelClass}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-full p-1.5 text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function HistoryDialog({
  items,
  copiedId,
  onCopy,
  onClear,
  onClose,
}: {
  items: HistoryItem[];
  copiedId: string | null;
  onCopy: (id: string, value: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  return (
    <Shell title={`Riwayat prompt (${items.length})`} onClose={onClose}>
      {items.length === 0 ? (
        <p className="text-xs text-[var(--yh-text-secondary)]">
          Belum ada riwayat. Salin sebuah prompt dan riwayatnya akan muncul di sini.
        </p>
      ) : (
        <>
          <ul className="space-y-2">
            {items.map((item) => {
              const id = `history-${item.at}-${item.title}`;
              return (
                <li
                  key={id}
                  className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-3"
                >
                  <p className="text-xs font-semibold text-[var(--yh-text-primary)]">
                    {item.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[var(--yh-text-secondary)]">
                    {item.prompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => onCopy(id, item.prompt)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1 text-[11px] font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                  >
                    {copiedId === id ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                    {copiedId === id ? "Tersalin" : "Salin lagi"}
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Bersihkan riwayat
          </button>
        </>
      )}
    </Shell>
  );
}

export function SubmitPromptDialog({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async () => {
    if (title.trim().length < 3 || prompt.trim().length < 15) {
      setNotice("Judul minimal 3 karakter dan prompt minimal 15 karakter.");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const message = [
        "Usulan prompt komunitas (AI Tools):",
        `Judul: ${title.trim()}`,
        `Kategori: ${category.trim() || "-"}`,
        "",
        prompt.trim(),
      ].join("\n");
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "AI Tools", message }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setNotice(payload.error || "Gagal mengirim usulan.");
        return;
      }
      setNotice("Terima kasih! Usulanmu masuk ke antrean kurasi.");
      setTitle("");
      setCategory("");
      setPrompt("");
    } catch {
      setNotice("Koneksi gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Kirim prompt ke komunitas" onClose={onClose}>
      <p className="text-xs text-[var(--yh-text-secondary)]">
        Usulan akan ditinjau dulu sebelum masuk ke pustaka.
      </p>
      <label className="flex flex-col gap-1 text-[11px] text-[var(--yh-text-muted)]">
        Judul
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-2.5 py-1.5 text-xs text-[var(--yh-text-primary)]"
        />
      </label>
      <label className="flex flex-col gap-1 text-[11px] text-[var(--yh-text-muted)]">
        Kategori (opsional)
        <input
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-2.5 py-1.5 text-xs text-[var(--yh-text-primary)]"
        />
      </label>
      <label className="flex flex-col gap-1 text-[11px] text-[var(--yh-text-muted)]">
        Isi prompt
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          rows={5}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-2.5 py-1.5 text-xs text-[var(--yh-text-primary)]"
        />
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="rounded-full border border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--yh-accent-text)] disabled:opacity-60"
        >
          {busy ? "Mengirim…" : "Kirim usulan"}
        </button>
      </div>
      {notice ? (
        <p role="status" className="text-xs text-[var(--yh-text-secondary)]">
          {notice}
        </p>
      ) : null}
    </Shell>
  );
}

export interface ChainEntry {
  id: string;
  title: string;
  prompt: string;
}

export function ChainDialog({
  items,
  copiedId,
  onMove,
  onRemove,
  onClear,
  onCopyAll,
  onClose,
}: {
  items: ChainEntry[];
  copiedId: string | null;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onCopyAll: () => void;
  onClose: () => void;
}) {
  return (
    <Shell title={`Alur prompt (${items.length})`} onClose={onClose}>
      {items.length === 0 ? (
        <p className="text-xs text-[var(--yh-text-secondary)]">
          Pilih beberapa prompt dengan tombol Alur, lalu susun urutannya di sini.
        </p>
      ) : (
        <ol className="space-y-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--yh-text-primary)]">
                  {index + 1}. {item.title}
                </p>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onMove(index, -1)}
                    disabled={index === 0}
                    aria-label="Naikkan urutan"
                    className="rounded-full p-1 text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMove(index, 1)}
                    disabled={index === items.length - 1}
                    aria-label="Turunkan urutan"
                    className="rounded-full p-1 text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label="Hapus dari alur"
                    className="rounded-full p-1 text-[var(--yh-text-muted)] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] text-[var(--yh-text-secondary)]">
                {item.prompt}
              </p>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onCopyAll}
          disabled={items.length === 0}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:opacity-40"
        >
          {copiedId === "chain" ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {copiedId === "chain" ? "Tersalin" : "Salin semua langkah"}
        </button>
        {items.length > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Kosongkan alur
          </button>
        ) : null}
      </div>
    </Shell>
  );
}
