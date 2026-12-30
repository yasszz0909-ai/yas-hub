"use client";

import Link from "next/link";
import {
  History,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface Entry {
  id?: string;
  category: string;
  title: string;
  description: string;
  mini_app_id?: string | null;
  order_index?: number;
}

interface VersionRow {
  version: string;
  release_date: string;
  description: string | null;
  is_major: boolean;
  entries: Entry[];
}

interface FormState {
  version: string;
  release_date: string;
  description: string;
  is_major: boolean;
  editing: string | null;
}

const CATEGORIES = [
  "added",
  "changed",
  "fixed",
  "security",
  "removed",
  "improvement",
  "feature",
  "important",
] as const;

const CATEGORY_LABEL: Record<string, string> = {
  added: "Added",
  changed: "Changed",
  fixed: "Fixed",
  security: "Security",
  removed: "Removed",
  improvement: "Improvement",
  feature: "Feature",
  important: "Important",
};

const CATEGORY_CLASS: Record<string, string> = {
  added: "bg-emerald-500/15 text-emerald-400",
  changed: "bg-sky-500/15 text-sky-400",
  fixed: "bg-amber-500/15 text-amber-400",
  security: "bg-red-500/15 text-red-400",
  removed: "bg-zinc-500/15 text-zinc-300",
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyForm(): FormState {
  return { version: "", release_date: today(), description: "", is_major: false, editing: null };
}

export default function AdminChangelogPage() {
  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState<FormState>(emptyForm());
  const [entries, setEntries] = useState<Entry[]>([
    { category: "added", title: "", description: "" },
  ]);
  const [busyVersion, setBusyVersion] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/changelog", { cache: "no-store" });
      const payload = (await response.json()) as { versions?: VersionRow[] };
      setVersions(payload.versions ?? []);
    } catch {
      setError("Gagal memuat changelog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setForm(emptyForm());
    setEntries([{ category: "added", title: "", description: "" }]);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (row: VersionRow) => {
    setForm({
      version: row.version,
      release_date: String(row.release_date).slice(0, 10),
      description: row.description ?? "",
      is_major: Boolean(row.is_major),
      editing: row.version,
    });
    setEntries(
      row.entries.length > 0
        ? row.entries.map((entry) => ({
            id: entry.id,
            category: entry.category,
            title: entry.title,
            description: entry.description ?? "",
            mini_app_id: entry.mini_app_id ?? null,
            order_index: entry.order_index,
          }))
        : [{ category: "added", title: "", description: "" }],
    );
    setFormError("");
    setModalOpen(true);
  };

  const save = async () => {
    setFormError("");
    if (!form.version.trim()) {
      setFormError("Versi wajib diisi (mis. 1.2.0).");
      return;
    }
    const cleanEntries = entries
      .filter((entry) => entry.title.trim() !== "")
      .map((entry, index) => ({
        id: entry.id,
        category: entry.category,
        title: entry.title.trim(),
        description: entry.description.trim(),
        mini_app_id: entry.mini_app_id ?? null,
        order_index: index,
      }));
    if (cleanEntries.length === 0) {
      setFormError("Minimal satu entri perlu judul.");
      return;
    }

    setSaving(true);
    try {
      const editing = form.editing;
      const response = await fetch(
        editing ? `/api/changelog?version=${encodeURIComponent(editing)}` : "/api/changelog",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            version: form.version.trim(),
            release_date: form.release_date,
            description: form.description.trim() || null,
            is_major: form.is_major,
            entries: cleanEntries,
          }),
        },
      );
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFormError(payload.error ?? "Gagal menyimpan changelog.");
        return;
      }
      setModalOpen(false);
      setNotice(editing ? `Versi ${editing} diperbarui.` : `Versi ${form.version} dibuat.`);
      await load();
    } catch {
      setFormError("Gagal menyimpan changelog.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (version: string) => {
    if (!window.confirm(`Hapus versi ${version} beserta entrinya?`)) return;
    setBusyVersion(version);
    try {
      const response = await fetch(`/api/changelog?version=${encodeURIComponent(version)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError("Gagal menghapus versi.");
        return;
      }
      setNotice(`Versi ${version} dihapus.`);
      await load();
    } finally {
      setBusyVersion(null);
    }
  };

  const publish = async (version: string) => {
    setBusyVersion(version);
    setError("");
    try {
      const response = await fetch("/api/admin/changelog/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ version }),
      });
      const payload = (await response.json()) as { error?: string; title?: string };
      if (!response.ok) {
        setError(payload.error ?? "Gagal menerbitkan pengumuman.");
        return;
      }
      setNotice(`Pengumuman diterbitkan: ${payload.title ?? version}`);
    } catch {
      setError("Gagal menerbitkan pengumuman.");
    } finally {
      setBusyVersion(null);
    }
  };

  const inputClass =
    "w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-[var(--yh-text-primary)] outline-none focus:border-[var(--yh-accent)]";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-xl font-bold text-[var(--yh-text-primary)]">
          <History className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
          Changelog
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/changelog/analytics"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3.5 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
          >
            Analitik
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-2 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Versi baru
          </button>
        </div>
      </div>

      {notice ? (
        <p className="rounded-[var(--yh-radius-control)] border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">Memuat changelog...</p>
      ) : versions.length === 0 ? (
        <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-sm text-[var(--yh-text-secondary)]">
          Belum ada versi changelog. Mulai dengan tombol &ldquo;Versi baru&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {versions.map((row) => (
            <article
              key={row.version}
              className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-[var(--yh-text-primary)]">
                    v{row.version}
                    {row.is_major ? (
                      <span className="rounded-full bg-[var(--yh-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--yh-accent-text)]">
                        Major
                      </span>
                    ) : null}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--yh-text-muted)]">
                    {String(row.release_date).slice(0, 10)}
                    {row.description ? ` · ${row.description}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void publish(row.version)}
                    disabled={busyVersion === row.version}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] disabled:opacity-50"
                  >
                    <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                    Terbitkan pengumuman
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(row.version)}
                    disabled={busyVersion === row.version}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-semibold text-red-400 hover:border-red-400 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>
              </div>

              <ul className="mt-3 space-y-1.5">
                {row.entries.map((entry, index) => (
                  <li key={entry.id ?? index} className="text-sm text-[var(--yh-text-secondary)]">
                    <span
                      className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        CATEGORY_CLASS[entry.category] ?? CATEGORY_CLASS.changed
                      }`}
                    >
                      {CATEGORY_LABEL[entry.category] ?? entry.category}
                    </span>
                    {entry.title}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4">
          <div className="my-8 w-full max-w-2xl rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--yh-text-primary)]">
                {form.editing ? `Edit versi ${form.editing}` : "Versi changelog baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup"
                className="text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-[var(--yh-text-secondary)]">
                Versi (semver)
                <input
                  value={form.version}
                  disabled={Boolean(form.editing)}
                  onChange={(event) => setForm({ ...form, version: event.target.value })}
                  placeholder="1.2.0"
                  className={`mt-1 ${inputClass} disabled:opacity-60`}
                />
              </label>
              <label className="block text-xs font-semibold text-[var(--yh-text-secondary)]">
                Tanggal rilis
                <input
                  type="date"
                  value={form.release_date}
                  onChange={(event) => setForm({ ...form, release_date: event.target.value })}
                  className={`mt-1 ${inputClass}`}
                />
              </label>
              <label className="flex items-end gap-2 pb-2 text-xs font-semibold text-[var(--yh-text-secondary)]">
                <input
                  type="checkbox"
                  checked={form.is_major}
                  onChange={(event) => setForm({ ...form, is_major: event.target.checked })}
                  className="h-4 w-4 accent-[var(--yh-accent)]"
                />
                Rilis major
              </label>
            </div>

            <label className="mt-3 block text-xs font-semibold text-[var(--yh-text-secondary)]">
              Deskripsi versi
              <textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                rows={2}
                className={`mt-1 ${inputClass}`}
              />
            </label>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--yh-text-secondary)]">Entri</p>
                <button
                  type="button"
                  onClick={() =>
                    setEntries([...entries, { category: "changed", title: "", description: "" }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--yh-accent-text)]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah entri
                </button>
              </div>
              {entries.map((entry, index) => (
                <div
                  key={index}
                  className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-muted)] p-3"
                >
                  <div className="flex gap-2">
                    <select
                      value={entry.category}
                      onChange={(event) => {
                        const next = [...entries];
                        next[index] = { ...next[index], category: event.target.value };
                        setEntries(next);
                      }}
                      className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-2 py-2 text-xs text-[var(--yh-text-primary)]"
                    >
                      {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {CATEGORY_LABEL[category]}
                        </option>
                      ))}
                    </select>
                    <input
                      value={entry.title}
                      placeholder="Judul entri"
                      onChange={(event) => {
                        const next = [...entries];
                        next[index] = { ...next[index], title: event.target.value };
                        setEntries(next);
                      }}
                      className={`flex-1 ${inputClass}`}
                    />
                    <button
                      type="button"
                      onClick={() => setEntries(entries.filter((_, i) => i !== index))}
                      aria-label="Hapus entri"
                      className="px-1 text-[var(--yh-text-muted)] hover:text-red-400"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <textarea
                    value={entry.description}
                    placeholder="Deskripsi singkat (opsional)"
                    rows={2}
                    onChange={(event) => {
                      const next = [...entries];
                      next[index] = { ...next[index], description: event.target.value };
                      setEntries(next);
                    }}
                    className={`mt-2 ${inputClass}`}
                  />
                </div>
              ))}
            </div>

            {formError ? <p className="mt-3 text-sm text-red-400">{formError}</p> : null}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-semibold text-[var(--yh-text-secondary)]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-[var(--yh-btn-primary-fg)] disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                Simpan
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
