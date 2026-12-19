"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, RefreshCw, Trash2 } from "lucide-react";

interface MonitoringPayload {
  runtime: {
    supabaseConfigured: boolean;
    dbReachable: boolean | null;
    serviceRoleConfigured: boolean;
    cloudinaryConfigured: boolean;
    sentryConfigured: boolean;
    rateLimitBackend: string;
  };
  queues: {
    pendingSubmissions: number | null;
    pendingDevelopers: number | null;
    queuedStoryCleanups: number | null;
  };
  errorLogs: {
    schemaReady: boolean;
    items: Array<{
      id: string;
      severity: string;
      source: string;
      message: string;
      route: string | null;
      created_at: string;
    }>;
  };
  checkedAt: string;
}

export default function AdminMonitoringPage() {
  const [data, setData] = useState<MonitoringPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/monitoring", { cache: "no-store" });
      if (!res.ok) {
        setMessage("Gagal memuat status monitoring.");
        return;
      }
      setData((await res.json()) as MonitoringPayload);
    } catch {
      setMessage("Tidak dapat terhubung ke endpoint monitoring.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const triggerStoryCleanup = async () => {
    setMessage("");
    try {
      const res = await fetch("/api/stories/cleanup", { method: "POST" });
      const payload = (await res.json().catch(() => ({}))) as {
        queued?: number;
        error?: string;
      };
      if (!res.ok) {
        setMessage(payload.error || "Gagal menjadwalkan pembersihan story.");
        return;
      }
      setMessage(`Berhasil menjadwalkan ${payload.queued ?? 0} story kedaluwarsa untuk dibersihkan.`);
      await load();
    } catch {
      setMessage("Kesalahan koneksi.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--yh-text-primary)]">
            <Activity className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Monitoring Sistem & Error Logs
          </h2>
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Status konfigurasi nyata tanpa angka palsu. Nilai &ldquo;Belum tersedia&rdquo; berarti skema/env belum aktif.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void triggerStoryCleanup()}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Antre Cleanup Story
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Cek Ulang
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

      {loading || !data ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">Memeriksa layanan...</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                label: "Supabase Env",
                value: data.runtime.supabaseConfigured ? "Terkonfigurasi" : "Belum diatur",
              },
              {
                label: "Jangkauan Database",
                value:
                  data.runtime.dbReachable === null
                    ? "Belum dicek"
                    : data.runtime.dbReachable
                      ? "Terjangkau"
                      : "Tidak terjangkau",
              },
              {
                label: "Cloudinary Media",
                value: data.runtime.cloudinaryConfigured ? "Terkonfigurasi" : "Opsional (belum diatur)",
              },
              {
                label: "Rate Limit Backend",
                value: data.runtime.rateLimitBackend === "upstash" ? "Upstash Redis" : "Memory Fallback",
              },
              {
                label: "Pengajuan Menunggu",
                value:
                  data.queues.pendingSubmissions === null
                    ? "Skema belum aktif"
                    : String(data.queues.pendingSubmissions),
              },
              {
                label: "Verifikasi Developer",
                value:
                  data.queues.pendingDevelopers === null
                    ? "Skema belum aktif"
                    : String(data.queues.pendingDevelopers),
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-4"
              >
                <p className="text-xs text-[var(--yh-text-muted)]">{item.label}</p>
                <p className="mt-1 text-base font-semibold text-[var(--yh-text-primary)]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <section>
            <h3 className="mb-3 text-lg font-bold text-[var(--yh-text-primary)]">
              Error Logs Terbaru
            </h3>
            {!data.errorLogs.schemaReady ? (
              <p className="text-sm text-[var(--yh-text-secondary)]">
                Tabel <code>app_error_logs</code> belum tersedia. Jalankan migrasi{" "}
                <code>20261218_013_monitoring_errors.sql</code>.
              </p>
            ) : data.errorLogs.items.length === 0 ? (
              <p className="text-sm text-[var(--yh-text-secondary)]">
                Belum ada error tercatat di database.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--yh-border-surface)] text-[var(--yh-text-muted)]">
                      <th className="py-2 pr-4">Waktu</th>
                      <th className="py-2 pr-4">Severity</th>
                      <th className="py-2 pr-4">Sumber</th>
                      <th className="py-2">Pesan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--yh-border-surface)]">
                    {data.errorLogs.items.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 pr-4 font-mono text-[var(--yh-text-muted)]">
                          {new Date(log.created_at).toLocaleString("id-ID")}
                        </td>
                        <td className="py-2 pr-4 font-semibold uppercase">{log.severity}</td>
                        <td className="py-2 pr-4">{log.source}</td>
                        <td className="py-2 text-[var(--yh-text-primary)]">{log.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
