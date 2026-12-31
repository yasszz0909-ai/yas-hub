"use client";

import { BarChart3, Eye, Megaphone, XCircle } from "lucide-react";
import { useEffect, useState } from "react";

interface AnalyticsItem {
  id: string;
  title: string;
  severity: string;
  isPublished: boolean;
  reads: number;
  dismisses: number;
  openRate: number;
  dismissRate: number;
}

interface AnalyticsPayload {
  totals?: {
    announcements: number;
    published: number;
    reads: number;
    dismisses: number;
    openRate: number;
  };
  items?: AnalyticsItem[];
  error?: string;
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--yh-text-muted)]">
        {icon}
        {label}
      </div>
      <p className="mt-1 text-2xl font-bold text-[var(--yh-text-primary)]">{value}</p>
    </div>
  );
}

export default function AdminAnnouncementAnalyticsPage() {
  const [payload, setPayload] = useState<AnalyticsPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/announcements/analytics", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as AnalyticsPayload;
        if (!active) return;
        if (!response.ok) {
          setError(data.error ?? "Gagal memuat analitik.");
          return;
        }
        setPayload(data);
      })
      .catch(() => {
        if (active) setError("Gagal memuat analitik.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totals = payload?.totals;
  const items = payload?.items ?? [];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="flex items-center gap-2 text-xl font-bold text-[var(--yh-text-primary)]">
          <BarChart3 className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
          Analitik Pengumuman
        </h1>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          Berdasarkan data baca dan tutup dari pengguna yang sudah login.
        </p>
      </header>

      {error ? (
        <p className="rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-[var(--yh-text-secondary)]">Memuat analitik...</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total pengumuman"
              value={`${totals?.announcements ?? 0}`}
              icon={<Megaphone className="h-3.5 w-3.5" aria-hidden="true" />}
            />
            <StatCard
              label="Terbit"
              value={`${totals?.published ?? 0}`}
              icon={<Megaphone className="h-3.5 w-3.5" aria-hidden="true" />}
            />
            <StatCard
              label="Sudah dibaca"
              value={`${totals?.reads ?? 0}`}
              icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            />
            <StatCard
              label="Rasio dibuka"
              value={`${totals?.openRate ?? 0}%`}
              icon={<BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />}
            />
          </div>

          {items.length === 0 ? (
            <p className="text-sm text-[var(--yh-text-secondary)]">Belum ada pengumuman.</p>
          ) : (
            <div className="overflow-x-auto rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="border-b border-[var(--yh-border-surface)] text-left text-xs uppercase tracking-wide text-[var(--yh-text-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Judul</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Dibaca</th>
                    <th className="px-4 py-3 font-semibold">Ditutup</th>
                    <th className="px-4 py-3 font-semibold">Rasio buka</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--yh-border-surface)]">
                  {items.map((item, index) => (
                    <tr
                      key={item.id}
                      className="yh-enter-item"
                      style={{ animationDelay: `${Math.min(index, 8) * 24}ms` }}
                    >
                      <td className="max-w-[280px] truncate px-4 py-3 font-medium text-[var(--yh-text-primary)]">
                        {item.title}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--yh-text-secondary)]">
                        {item.isPublished ? "Terbit" : "Draft"}
                      </td>
                      <td className="px-4 py-3 text-[var(--yh-text-secondary)]">{item.reads}</td>
                      <td className="px-4 py-3 text-[var(--yh-text-secondary)]">
                        <span className="inline-flex items-center gap-1">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          {item.dismisses}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--yh-text-secondary)]">{item.openRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
