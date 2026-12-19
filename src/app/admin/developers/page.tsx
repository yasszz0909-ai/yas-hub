"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Ban, XCircle, RefreshCw } from "lucide-react";

interface DeveloperRow {
  user_id: string;
  display_name: string;
  handle: string | null;
  bio: string;
  website_url: string | null;
  verification_status: "pending" | "approved" | "suspended" | "rejected";
  is_active: boolean;
  review_note: string | null;
  updated_at: string;
}

export default function AdminDevelopersPage() {
  const [rows, setRows] = useState<DeveloperRow[]>([]);
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/developers", { cache: "no-store" });
      const payload = (await res.json()) as {
        schemaReady?: boolean;
        data?: DeveloperRow[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setMessage(payload.error || "Gagal memuat data developer.");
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
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const updateStatus = async (
    userId: string,
    verificationStatus: "approved" | "suspended" | "rejected"
  ) => {
    setBusyId(userId);
    setMessage("");
    try {
      const res = await fetch(`/api/admin/developers/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verificationStatus,
          isActive: verificationStatus === "approved",
          reviewNote: `Diperbarui oleh Admin menjadi ${verificationStatus}.`,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMessage(payload.error || "Gagal memperbarui status developer.");
        return;
      }
      setMessage(`Status developer berhasil diubah ke "${verificationStatus}".`);
      await load();
    } catch {
      setMessage("Terjadi kesalahan koneksi.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">
            Manajemen Developer
          </h2>
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Verifikasi pengajuan developer secara eksplisit. Peran Developer tidak otomatis memberi akses Admin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Muat Ulang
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

      {loading ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">Memuat daftar developer...</p>
      ) : !schemaReady ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">
          Skema <code>developer_profiles</code> belum dijalankan di Supabase. Tinjau{" "}
          <code>supabase/migrations/20261218_008_developer_system.sql</code>.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">
          Belum ada pengajuan developer.
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((dev) => (
            <div
              key={dev.user_id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--yh-text-primary)]">
                    {dev.display_name}
                  </span>
                  {dev.handle && (
                    <span className="font-mono text-xs text-[var(--yh-text-muted)]">
                      @{dev.handle}
                    </span>
                  )}
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--yh-accent-text)]">
                    {dev.verification_status}
                  </span>
                </div>
                {dev.bio && (
                  <p className="text-sm text-[var(--yh-text-secondary)]">{dev.bio}</p>
                )}
                <p className="font-mono text-xs text-[var(--yh-text-muted)]">
                  ID: {dev.user_id}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === dev.user_id}
                  onClick={() => void updateStatus(dev.user_id, "approved")}
                  className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Setujui
                </button>
                <button
                  type="button"
                  disabled={busyId === dev.user_id}
                  onClick={() => void updateStatus(dev.user_id, "suspended")}
                  className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-amber-500/40 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 disabled:opacity-60"
                >
                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                  Tangguhkan
                </button>
                <button
                  type="button"
                  disabled={busyId === dev.user_id}
                  onClick={() => void updateStatus(dev.user_id, "rejected")}
                  className="inline-flex items-center gap-1 rounded-[var(--yh-radius-control)] border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 disabled:opacity-60"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Tolak
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
