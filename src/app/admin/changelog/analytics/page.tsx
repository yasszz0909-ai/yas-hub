"use client";

import { BarChart3, Eye, Users } from "lucide-react";
import { useEffect, useState } from "react";

interface AnalyticsItem {
  version: string;
  releaseDate: string | null;
  isMajor: boolean;
  views: number;
  viewers: number;
  readers: number;
  readRate: number;
}

interface AnalyticsPayload {
  totals?: { versions: number; views: number; viewers: number };
  items?: AnalyticsItem[];
  error?: string;
}

export default function AdminChangelogAnalyticsPage() {
  const [payload, setPayload] = useState<AnalyticsPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/changelog/analytics", { cache: "no-store" })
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
          Analitik Changelog
        </h1>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          Jumlah tampilan versi dan rasio pembaca yang menandai changelog sebagai sudah dilihat.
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
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
              <p className="text-xs font-semibold text-[var(--yh-text-muted)]">Total versi</p>
              <p className="mt-1 text-2xl font-bold text-[var(--yh-text-primary)]">
                {totals?.versions ?? 0}
              </p>
            </div>
            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
              <p className="flex items-center gap-1 text-xs font-semibold text-[var(--yh-text-muted)]">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Total tampilan
              </p>
              <p className="mt-1 text-2xl font-bold text-[var(--yh-text-primary)]">
                {totals?.views ?? 0}
              </p>
            </div>
            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
              <p className="flex items-center gap-1 text-xs font-semibold text-[var(--yh-text-muted)]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" /> Total penonton unik
              </p>
              <p className="mt-1 text-2xl font-bold text-[var(--yh-text-primary)]">
                {totals?.viewers ?? 0}
              </p>
            </div>
          </div>

          {items.length === 0 ? (
            <p className="text-sm text-[var(--yh-text-secondary)]">Belum ada versi changelog.</p>
          ) : (
            <div className="overflow-x-auto rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="border-b border-[var(--yh-border-surface)] text-left text-xs uppercase tracking-wide text-[var(--yh-text-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Versi</th>
                    <th className="px-4 py-3 font-semibold">Tampilan</th>
                    <th className="px-4 py-3 font-semibold">Penonton unik</th>
                    <th className="px-4 py-3 font-semibold">Sudah dibaca</th>
                    <th className="px-4 py-3 font-semibold">Rasio baca</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--yh-border-surface)]">
                  {items.map((item, index) => (
                    <tr
                      key={item.version}
                      className="yh-enter-item"
                      style={{ animationDelay: `${Math.min(index, 8) * 24}ms` }}
                    >
                      <td className="px-4 py-3 font-mono text-[var(--yh-text-primary)]">
                        v{item.version}
                      </td>
                      <td className="px-4 py-3 text-[var(--yh-text-secondary)]">{item.views}</td>
                      <td className="px-4 py-3 text-[var(--yh-text-secondary)]">{item.viewers}</td>
                      <td className="px-4 py-3 text-[var(--yh-text-secondary)]">{item.readers}</td>
                      <td className="px-4 py-3 text-[var(--yh-text-secondary)]">{item.readRate}%</td>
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
