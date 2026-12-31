"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Send, Trash2 } from "lucide-react";
import {
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "@/lib/mini-app-lifecycle";

interface Submission {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  category: string;
  version: string;
  status: SubmissionStatus;
  reviewer_notes: string | null;
  updated_at: string;
}

export default function DeveloperSubmissionsPage() {
  const [items, setItems] = useState<Submission[]>([]);
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Utilitas");
  const [version, setVersion] = useState("1.0.0");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/developer/submissions", { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        schemaReady?: boolean;
        data?: Submission[];
      };
      setSchemaReady(payload.schemaReady !== false);
      setItems(payload.data ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/developer/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim(),
          name: name.trim(),
          shortDescription: shortDescription.trim(),
          description: description.trim(),
          category: category.trim(),
          version: version.trim(),
          releaseNotes: releaseNotes.trim(),
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMessage(payload.error || "Gagal membuat draf MiniApp.");
        return;
      }
      setMessage("Draf MiniApp berhasil dibuat.");
      setShowForm(false);
      setSlug("");
      setName("");
      setShortDescription("");
      setDescription("");
      setReleaseNotes("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForReview = async (id: string) => {
    setMessage("");
    const res = await fetch(`/api/developer/submissions/${id}`, { method: "POST" });
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setMessage(payload.error || "Gagal mengirim pengajuan.");
      return;
    }
    setMessage("Pengajuan dikirim untuk tinjauan Admin.");
    await load();
  };

  const handleDeleteDraft = async (id: string) => {
    setMessage("");
    const res = await fetch(`/api/developer/submissions/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage("Draf dihapus.");
      await load();
    } else {
      setMessage("Hanya draf yang dapat dihapus.");
    }
  };

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/developer"
              className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--yh-accent-text)] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Developer Portal
            </Link>
            <h1 className="text-3xl font-bold text-[var(--yh-text-primary)]">
              Pengajuan MiniApp Saya
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buat Draf Baru
          </button>
        </div>

        {message && (
          <div
            role="status"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] px-4 py-3 text-sm text-[var(--yh-accent-text)]"
          >
            {message}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)]"
          >
            <h2 className="text-lg font-bold text-[var(--yh-text-primary)]">
              Draf MiniApp Baru
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Nama MiniApp"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
              />
              <input
                type="text"
                required
                placeholder="slug-mini-app"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 font-mono text-sm text-[var(--yh-text-primary)]"
              />
              <input
                type="text"
                required
                placeholder="Kategori (mis. Utilitas)"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
              />
              <input
                type="text"
                required
                placeholder="1.0.0"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 font-mono text-sm text-[var(--yh-text-primary)]"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Deskripsi singkat (10–200 karakter)"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
            />
            <textarea
              required
              rows={4}
              placeholder="Deskripsi lengkap & manfaat MiniApp"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
            />
            <textarea
              rows={2}
              placeholder="Catatan rilis (opsional)"
              value={releaseNotes}
              onChange={(e) => setReleaseNotes(e.target.value)}
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan Draf"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm text-[var(--yh-text-secondary)]"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">Memuat pengajuan...</p>
        ) : !schemaReady ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Tabel <code>mini_app_submissions</code> belum tersedia. Jalankan migrasi{" "}
            <code>20261218_008_developer_system.sql</code>.
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-8 text-center text-sm text-[var(--yh-text-secondary)]">
            Belum ada pengajuan MiniApp. Klik &ldquo;Buat Draf Baru&rdquo; untuk memulai.
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={item.id}
                style={{ animationDelay: `${Math.min(index, 8) * 32}ms` }}
                className="yh-enter-item space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-[var(--yh-text-primary)]">
                      {item.name}{" "}
                      <span className="font-mono text-xs font-normal text-[var(--yh-text-muted)]">
                        {item.slug} · v{item.version}
                      </span>
                    </h2>
                    <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
                      {item.short_description}
                    </p>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--yh-accent-text)]">
                    {SUBMISSION_STATUS_LABELS[item.status]}
                  </span>
                </div>

                {item.reviewer_notes && (
                  <p className="rounded-[var(--yh-radius-control)] border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    Umpan balik Admin: {item.reviewer_notes}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {(item.status === "draft" || item.status === "changes_requested") && (
                    <button
                      type="button"
                      onClick={() => void handleSubmitForReview(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)]"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.status === "changes_requested" ? "Kirim Ulang" : "Ajukan Tinjauan"}
                    </button>
                  )}
                  {item.status === "draft" && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteDraft(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus Draf
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
