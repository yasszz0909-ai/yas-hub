"use client";

import { useState, type FormEvent } from "react";
import { Bug } from "lucide-react";
import { useToast } from "@/components/Common/Toast";

export default function BugReportPage() {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setStatus("");
    setError("");
    try {
      const res = await fetch("/api/bug-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, steps, url }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(payload.error || "Gagal mengirim laporan.");
        toast.show(payload.error || "Gagal mengirim laporan.", "error");
        return;
      }
      setStatus("Laporan bug terkirim. Terima kasih.");
      toast.show("Laporan bug terkirim.", "success");
      setTitle("");
      setDescription("");
      setSteps("");
      setUrl("");
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-2xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header>
          <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
            <Bug className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Laporan Bug
          </h1>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Laporkan masalah yang Anda temukan agar dapat diperbaiki.
          </p>
        </header>
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)]"
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]">
              Judul
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]">
              Deskripsi
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]">
              Langkah Reproduksi (opsional)
            </label>
            <textarea
              rows={3}
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]">
              URL Halaman (opsional)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          {status && (
            <p role="status" className="text-sm text-[var(--yh-accent-text)]">
              {status}
            </p>
          )}
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-60"
          >
            {sending ? "Mengirim..." : "Kirim Laporan"}
          </button>
        </form>
      </div>
    </section>
  );
}