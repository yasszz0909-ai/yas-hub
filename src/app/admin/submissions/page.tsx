"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  ADMIN_ALLOWED_TRANSITIONS,
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "@/lib/mini-app-lifecycle";

interface SubmissionRow {
  id: string;
  developer_user_id: string;
  slug: string;
  name: string;
  short_description: string;
  category: string;
  version: string;
  status: SubmissionStatus;
  reviewer_notes: string | null;
  updated_at: string;
}

export default function AdminSubmissionsPage() {
  const [rows, setRows] = useState<SubmissionRow[]>([]);
  const [filter, setFilter] = useState("");
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const qs = filter ? `?status=${encodeURIComponent(filter)}` : "";
      const res = await fetch(`/api/admin/submissions${qs}`, { cache: "no-store" });
      const payload = (await res.json()) as {
        schemaReady?: boolean;
        data?: SubmissionRow[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setMessage(payload.error || "Gagal memuat pengajuan MiniApp.");
        return;
      }
      setSchemaReady(payload.schemaReady !== false);
      setRows(payload.data ?? []);
      if (payload.message) setMessage(payload.message);
    } catch {
      setMessage("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const handleTransition = async (id: string, nextStatus: SubmissionStatus) => {
    setBusyId(id);
    setMessage("");
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nextStatus,
          notes: (notesById[id] || "").trim(),
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMessage(payload.error || "Transisi status ditolak oleh server.");
        return;
      }
      setMessage(`Pengajuan diperbarui ke "${SUBMISSION_STATUS_LABELS[nextStatus]}".`);
      await load();
    } catch {
      setMessage("Kesalahan koneksi.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">
            Tinjauan Pengajuan MiniApp
          </h2>
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Alur 7 status terverifikasi server. Self-approval diblokir oleh backend dan database trigger.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter status pengajuan"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-1.5 text-xs text-[var(--yh-text-primary)]"
          >
            <option value="">Semua status</option>
            {(Object.keys(SUBMISSION_STATUS_LABELS) as SubmissionStatus[]).map((st) => (
              <option key={st} value={st}>
                {SUBMISSION_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {message && (
        <div
          role="status"
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] px-4 py-3 text-sm text-[var(--yh-accent-text)]"
        >
          {message}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">Memuat pengajuan...</p>
      ) : !schemaReady ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">
          Skema <code>mini_app_submissions</code> belum tersedia. Jalankan migrasi{" "}
          <code>20261218_008_developer_system.sql</code>.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">
          Tidak ada pengajuan pada filter ini.
        </p>
      ) : (
        <div className="space-y-4">
          {rows.map((sub) => {
            const allowedNext = ADMIN_ALLOWED_TRANSITIONS[sub.status] ?? [];
            return (
              <div
                key={sub.id}
                className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--yh-text-primary)]">
                      {sub.name}{" "}
                      <span className="font-mono text-xs font-normal text-[var(--yh-text-muted)]">
                        ({sub.slug} · v{sub.version})
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
                      {sub.short_description}
                    </p>
                    <p className="mt-1 text-xs text-[var(--yh-text-muted)]">
                      Kategori: {sub.category} · Pemilik: {sub.developer_user_id}
                    </p>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--yh-accent-text)]">
                    {SUBMISSION_STATUS_LABELS[sub.status]}
                  </span>
                </div>

                {sub.reviewer_notes && (
                  <p className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-2 text-xs text-[var(--yh-text-secondary)]">
                    Catatan sebelumnya: {sub.reviewer_notes}
                  </p>
                )}

                <input
                  type="text"
                  value={notesById[sub.id] ?? ""}
                  onChange={(e) =>
                    setNotesById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                  }
                  placeholder="Catatan tinjauan untuk developer (opsional)..."
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3 py-2 text-xs text-[var(--yh-text-primary)]"
                />

                <div className="flex flex-wrap gap-2">
                  {allowedNext.map((next) => (
                    <button
                      key={next}
                      type="button"
                      disabled={busyId === sub.id}
                      onClick={() => void handleTransition(sub.id, next)}
                      className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-strong)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:opacity-60"
                    >
                      Ubah ke {SUBMISSION_STATUS_LABELS[next]}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
