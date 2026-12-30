"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Megaphone, Pencil, Plus, Trash2, Eye, X } from "lucide-react";

import { MarkdownLite } from "@/lib/markdown-lite";

interface Announcement {
  id: string;
  title: string;
  content: string;
  severity: "info" | "warning" | "success" | "critical";
  target_role: "all" | "authenticated" | "admin";
  target_app?: string | null;
  content_format?: string | null;
  cta_label?: string | null;
  cta_url?: string | null;
  is_published: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface FormState {
  id: string | null;
  title: string;
  content: string;
  severity: Announcement["severity"];
  targetRole: Announcement["target_role"];
  targetApp: string;
  contentFormat: "plain" | "markdown";
  ctaLabel: string;
  ctaUrl: string;
  isPublished: boolean;
  startsAt: string;
  endsAt: string;
}

const EMPTY_FORM: FormState = {
  id: null,
  title: "",
  content: "",
  severity: "info",
  targetRole: "all",
  targetApp: "",
  contentFormat: "plain",
  ctaLabel: "",
  ctaUrl: "",
  isPublished: false,
  startsAt: "",
  endsAt: "",
};

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function AdminAnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [schemaNotice, setSchemaNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<Announcement | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    setError("");
    setSchemaNotice("");
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter) params.set("status", statusFilter);
    if (severityFilter) params.set("severity", severityFilter);

    try {
      const res = await fetch(`/api/admin/announcements?${params.toString()}`);
      const payload = (await res.json()) as {
        data?: Announcement[];
        pagination?: Pagination;
        schemaReady?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(payload.error || "Gagal memuat pengumuman.");
        return;
      }
      if (payload.schemaReady === false) {
        setSchemaNotice(
          payload.message || "Tabel announcements belum tersedia di Supabase."
        );
      }
      setItems(payload.data ?? []);
      if (payload.pagination) setPagination(payload.pagination);
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, severityFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchAnnouncements();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchAnnouncements]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalError("");
    setModalOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setForm({
      id: item.id,
      title: item.title,
      content: item.content,
      severity: item.severity,
      targetRole: item.target_role,
      targetApp: item.target_app ?? "",
      contentFormat: item.content_format === "markdown" ? "markdown" : "plain",
      ctaLabel: item.cta_label ?? "",
      ctaUrl: item.cta_url ?? "",
      isPublished: item.is_published,
      startsAt: toDatetimeLocal(item.starts_at),
      endsAt: toDatetimeLocal(item.ends_at),
    });
    setModalError("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setModalError("");
    try {
      const payload = {
        title: form.title,
        content: form.content,
        severity: form.severity,
        targetRole: form.targetRole,
        targetApp: form.targetApp || null,
        contentFormat: form.contentFormat,
        ctaLabel: form.ctaLabel || null,
        ctaUrl: form.ctaUrl || null,
        isPublished: form.isPublished,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      };
      const res = await fetch(
        form.id
          ? `/api/admin/announcements?id=${encodeURIComponent(form.id)}`
          : "/api/admin/announcements",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setModalError(data.error || "Gagal menyimpan pengumuman.");
        return;
      }
      setModalOpen(false);
      await fetchAnnouncements();
    } catch {
      setModalError("Koneksi gagal.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: Announcement) => {
    const res = await fetch(`/api/admin/announcements?id=${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !item.is_published }),
    });
    if (res.ok) {
      await fetchAnnouncements();
    } else {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error || "Gagal mengubah status publikasi.");
    }
  };

  const handleDelete = async (item: Announcement) => {
    const res = await fetch(`/api/admin/announcements?id=${encodeURIComponent(item.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await fetchAnnouncements();
    } else {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error || "Gagal menghapus pengumuman.");
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-[var(--yh-text-primary)]">
            <Megaphone className="h-6 w-6 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Pengumuman Platform
          </h2>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Kelola pengumuman terbitan, jadwal tayang, tingkat urgensi, dan target pengguna.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/announcements/analytics"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
          >
            Analitik
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buat Pengumuman
          </button>
        </div>
      </div>

      {schemaNotice && (
        <div className="mb-5 rounded-[var(--yh-radius-card)] border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
          {schemaNotice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-[var(--yh-radius-card)] border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari judul atau isi..."
          className="min-w-[220px] flex-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm text-[var(--yh-text-primary)]"
        />
        <select
          aria-label="Filter status publikasi"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
        >
          <option value="">Semua Status</option>
          <option value="published">Terbit</option>
          <option value="draft">Draft</option>
        </select>
        <select
          aria-label="Filter tingkat urgensi"
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
        >
          <option value="">Semua Urgensi</option>
          <option value="info">Info</option>
          <option value="success">Sukses</option>
          <option value="warning">Peringatan</option>
          <option value="critical">Kritis</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--yh-text-secondary)]">Memuat...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--yh-text-secondary)]">
            Belum ada pengumuman.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50">
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                  Judul
                </th>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                  Urgensi
                </th>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                  Target
                </th>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                  Status
                </th>
                <th className="p-4 text-left text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--yh-border-surface)]">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="p-4">
                    <p className="font-semibold text-[var(--yh-text-primary)]">{item.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--yh-text-secondary)]">
                      {item.content}
                    </p>
                  </td>
                  <td className="p-4 uppercase text-xs font-semibold text-[var(--yh-text-secondary)]">
                    {item.severity}
                  </td>
                  <td className="p-4 text-xs text-[var(--yh-text-secondary)]">
                    {item.target_role}
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(item)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        item.is_published
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]"
                      }`}
                    >
                      {item.is_published ? "Terbit" : "Draft"}
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        aria-label={`Pratinjau ${item.title}`}
                        className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-1.5 hover:border-[var(--yh-accent)]"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-1.5 hover:border-[var(--yh-accent)]"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`Hapus ${item.title}`}
                        className="rounded-[var(--yh-radius-control)] border border-red-500/30 p-1.5 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between text-sm">
          <p className="text-[var(--yh-text-secondary)]">
            Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} total)
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 disabled:opacity-50"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-primary)] p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--yh-text-primary)]">
                {form.id ? "Edit Pengumuman" : "Buat Pengumuman"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup modal"
                className="rounded p-1 hover:bg-[var(--yh-bg-muted)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {modalError && (
              <p
                role="alert"
                className="mb-4 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
              >
                {modalError}
              </p>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                  Judul
                </label>
                <input
                  required
                  maxLength={160}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                  Isi Pengumuman
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={4000}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-[var(--yh-text-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                  Format Konten
                </label>
                <select
                  value={form.contentFormat}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contentFormat: e.target.value === "markdown" ? "markdown" : "plain",
                    })
                  }
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
                >
                  <option value="plain">Teks biasa</option>
                  <option value="markdown">Markdown (tebal, miring, tautan, daftar)</option>
                </select>
                {form.contentFormat === "markdown" && form.content.trim() ? (
                  <div className="mt-2 rounded-[var(--yh-radius-control)] border border-dashed border-[var(--yh-border-surface)] p-3 text-sm text-[var(--yh-text-primary)]">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--yh-text-muted)]">
                      Pratinjau
                    </p>
                    <MarkdownLite text={form.content} />
                  </div>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                    Urgensi
                  </label>
                  <select
                    value={form.severity}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        severity: e.target.value as Announcement["severity"],
                      })
                    }
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
                  >
                    <option value="info">Info</option>
                    <option value="success">Sukses</option>
                    <option value="warning">Peringatan</option>
                    <option value="critical">Kritis</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                    Target Audiens
                  </label>
                  <select
                    value={form.targetRole}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        targetRole: e.target.value as Announcement["target_role"],
                      })
                    }
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
                  >
                    <option value="all">Semua Pengunjung</option>
                    <option value="authenticated">Pengguna Login</option>
                    <option value="admin">Hanya Admin</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                    Target MiniApp (opsional)
                  </label>
                  <input
                    value={form.targetApp}
                    onChange={(e) => setForm({ ...form, targetApp: e.target.value })}
                    placeholder="anime-hub"
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-[11px] text-[var(--yh-text-muted)]">
                    Kosongkan agar tampil di semua halaman.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                    Label tombol CTA (opsional)
                  </label>
                  <input
                    value={form.ctaLabel}
                    onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                    placeholder="Buka"
                    maxLength={60}
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                  URL tombol CTA (opsional)
                </label>
                <input
                  value={form.ctaUrl}
                  onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
                  placeholder="/apps/anime-hub atau https://..."
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                    Mulai Tayang (opsional)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--yh-text-secondary)]">
                    Selesai Tayang (opsional)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-[var(--yh-text-primary)]">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  className="h-4 w-4 accent-[var(--yh-accent)]"
                />
                Terbitkan sekarang
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-primary)] p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--yh-text-primary)]">
                Pratinjau Pengumuman
              </h3>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Tutup pratinjau"
                className="rounded p-1 hover:bg-[var(--yh-bg-muted)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] p-4">
              <p className="font-semibold text-[var(--yh-text-primary)]">
                {previewItem.title}
              </p>
              <p className="mt-1 whitespace-pre-line text-sm text-[var(--yh-text-secondary)]">
                {previewItem.content}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
