"use client";

import { useState, type FormEvent } from "react";
import { MessageSquare } from "lucide-react";
import { useToast } from "@/components/Common/Toast";

export default function FeedbackPage() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setStatus("");
    setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(payload.error || "Gagal mengirim feedback.");
        toast.show(payload.error || "Gagal mengirim feedback.", "error");
        return;
      }
      setStatus("Terima kasih atas masukan Anda.");
      toast.show("Feedback terkirim.", "success");
      setMessage("");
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
            <MessageSquare className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Feedback
          </h1>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Kirim saran atau masukan untuk pengembangan Yas-Hub.
          </p>
        </header>
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)]"
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]">
              Nama (opsional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]">
              Email (opsional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]">
              Pesan
            </label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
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
            {sending ? "Mengirim..." : "Kirim Feedback"}
          </button>
        </form>
      </div>
    </section>
  );
}