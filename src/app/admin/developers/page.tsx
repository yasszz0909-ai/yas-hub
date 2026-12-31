"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Ban, XCircle, RefreshCw } from "lucide-react";
import PageHeader from "@/components/Common/PageHeader";
import DataTable from "@/components/admin/DataTable";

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

const STATUS_BADGE: Record<DeveloperRow["verification_status"], string> = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  approved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  suspended: "border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  rejected: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
};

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
      <PageHeader
        eyebrow="Kelola"
        title="Manajemen Developer"
        description="Verifikasi pengajuan developer secara eksplisit. Peran Developer tidak otomatis memberi akses Admin."
        actions={
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Muat Ulang
          </button>
        }
      />

      {message && (
        <div
          role="status"
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] px-4 py-3 text-sm text-[var(--yh-accent-text)]"
        >
          {message}
        </div>
      )}

      {!schemaReady ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">
          Skema <code>developer_profiles</code> belum dijalankan di Supabase. Tinjau{" "}
          <code>supabase/migrations/20261218_008_developer_system.sql</code>.
        </p>
      ) : (
        <DataTable<DeveloperRow>
          rows={rows}
          loading={loading}
          rowKey={(dev) => dev.user_id}
          searchText={(dev) =>
            `${dev.display_name} ${dev.handle ?? ""} ${dev.bio} ${dev.verification_status}`
          }
          searchPlaceholder="Cari nama, handle, status, atau bio…"
          emptyLabel="Belum ada pengajuan developer."
          caption="Daftar pengajuan developer"
          columns={[
            {
              key: "developer",
              header: "Developer",
              sortBy: (dev) => dev.display_name,
              render: (dev) => (
                <div className="min-w-[180px] space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--yh-text-primary)]">
                      {dev.display_name}
                    </span>
                    {dev.handle && (
                      <span className="font-mono text-xs text-[var(--yh-text-muted)]">
                        @{dev.handle}
                      </span>
                    )}
                  </div>
                  {dev.bio && (
                    <p className="max-w-md text-xs text-[var(--yh-text-secondary)]">{dev.bio}</p>
                  )}
                  <p className="font-mono text-[11px] text-[var(--yh-text-muted)]">
                    ID: {dev.user_id}
                  </p>
                </div>
              ),
            },
            {
              key: "status",
              header: "Status",
              sortBy: (dev) => dev.verification_status,
              render: (dev) => (
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${STATUS_BADGE[dev.verification_status]}`}
                >
                  {dev.verification_status}
                </span>
              ),
            },
            {
              key: "updated",
              header: "Diperbarui",
              sortBy: (dev) => dev.updated_at,
              className: "whitespace-nowrap text-xs text-[var(--yh-text-secondary)]",
              render: (dev) => {
                const date = new Date(dev.updated_at);
                return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("id-ID");
              },
            },
            {
              key: "actions",
              header: "Tindakan",
              render: (dev) => (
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
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
