import Link from "next/link";
import { Check, X } from "lucide-react";
import PageHeader from "@/components/Common/PageHeader";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

import { isSupabaseSchemaMissingError } from "@/lib/api-utils";

interface MiniAppStat {
  total: number;
  active: number;
  hidden: number;
  maintenance: number;
  comingSoon: number;
  disabled: number;
  deprecated: number;
  planned: number;
  implemented: number;
}

function getThirtyDaysAgoIso(): string {
  const now = new Date();
  now.setDate(now.getDate() - 30);
  return now.toISOString();
}

export default async function AdminOverview() {
  let allApps: { availability_status: string; implementation_status: string }[] | null = [];
  let analyticsSchemaReady = false;
  let totalEvents30d = 0;
  let topApps30d: Array<{ miniAppId: string; opens: number }> = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data, error: appsError } = await supabase
      .from("mini_apps")
      .select("availability_status, implementation_status");

    if (appsError && !isSupabaseSchemaMissingError(appsError)) {
      console.error("Error fetching admin stats:", appsError);
    }
    allApps = data;

    const sinceIso = getThirtyDaysAgoIso();
    const { data: eventsData, error: eventsError } = await supabase
      .from("mini_app_events")
      .select("mini_app_id, event_type")
      .gte("created_at", sinceIso)
      .limit(5000);

    if (!eventsError && eventsData) {
      analyticsSchemaReady = true;
      totalEvents30d = eventsData.length;
      const counts: Record<string, number> = {};
      for (const row of eventsData) {
        if (row.event_type === "app_open") {
          const id = String(row.mini_app_id);
          counts[id] = (counts[id] ?? 0) + 1;
        }
      }
      topApps30d = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([miniAppId, opens]) => ({ miniAppId, opens }));
    }
  }

  const stats: MiniAppStat = {
    total: allApps?.length || 0,
    active: 0,
    hidden: 0,
    maintenance: 0,
    comingSoon: 0,
    disabled: 0,
    deprecated: 0,
    planned: 0,
    implemented: 0,
  };

  allApps?.forEach((app) => {
    switch (app.availability_status) {
      case "active":
        stats.active++;
        break;
      case "hidden":
        stats.hidden++;
        break;
      case "maintenance":
        stats.maintenance++;
        break;
      case "coming-soon":
        stats.comingSoon++;
        break;
      case "disabled":
        stats.disabled++;
        break;
      case "deprecated":
        stats.deprecated++;
        break;
    }
    if (app.implementation_status === "implemented") {
      stats.implemented++;
    } else if (app.implementation_status === "planned") {
      stats.planned++;
    }
  });

  const statCards = [
    { label: "Total MiniApp", value: stats.total, color: "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]" },
    { label: "Aktif", value: stats.active, color: "bg-green-500/15 text-green-700 dark:text-green-300" },
    { label: "Tersembunyi", value: stats.hidden, color: "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]" },
    { label: "Pemeliharaan", value: stats.maintenance, color: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
    { label: "Segera Hadir", value: stats.comingSoon, color: "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]" },
    { label: "Dinonaktifkan", value: stats.disabled, color: "bg-red-500/15 text-red-700 dark:text-red-300" },
    { label: "Usang", value: stats.deprecated, color: "bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]" },
    { label: "Diterapkan", value: stats.implemented, color: "bg-blue-500/15 text-blue-700 dark:text-blue-300" },
    { label: "Direncanakan", value: stats.planned, color: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Pantau"
        title="Admin Center"
        description="Kelola MiniApp, pantau platform, dan lihat audit log dari satu tempat."
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {statCards.map((stat, index) => (
          <div
            key={stat.label}
            style={{ animationDelay: `${Math.min(index, 8) * 32}ms` }}
            className={`yh-enter-item rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] ${stat.color}`}
          >
            <p className="text-sm font-medium">{stat.label}</p>
            <p className="mt-2 text-3xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
          <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">Quick Actions</h2>
          <p className="mt-2 text-sm text-[var(--yh-text-secondary)]">
            Tindakan cepat untuk pengelolaan MiniApp.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/admin/mini-apps?new=true"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
            >
              Tambah MiniApp Baru
            </Link>
            <Link
              href="/admin/mini-apps"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Kelola Semua MiniApp
            </Link>
            <Link
              href="/admin/audit-logs"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Lihat Audit Logs
            </Link>
            <Link
              href="/admin/announcements"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Kelola Pengumuman
            </Link>
            <Link
              href="/admin/developers"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Verifikasi Developer
            </Link>
            <Link
              href="/admin/submissions"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Tinjau Pengajuan
            </Link>
            <Link
              href="/admin/monitoring"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Monitoring Sistem
            </Link>
            <Link
              href="/admin/users"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Kelola Pengguna
            </Link>
          </div>

          <div className="mt-6 border-t border-[var(--yh-border-surface)] pt-5">
            <h3 className="text-sm font-semibold text-[var(--yh-text-primary)]">
              Analitik 30 Hari Terakhir (Real Data)
            </h3>
            {analyticsSchemaReady ? (
              <div className="mt-2 space-y-2 text-sm text-[var(--yh-text-secondary)]">
                <p>
                  Total event tercatat:{" "}
                  <strong className="text-[var(--yh-text-primary)]">{totalEvents30d}</strong>
                </p>
                {topApps30d.length > 0 ? (
                  <ul className="space-y-1 text-xs">
                    {topApps30d.map((item) => (
                      <li key={item.miniAppId} className="flex justify-between">
                        <span className="font-mono">{item.miniAppId}</span>
                        <span>{item.opens} dibuka</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--yh-text-muted)]">
                    Belum ada event pembukaan MiniApp pada periode ini.
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--yh-text-muted)]">
                Tabel <code>mini_app_events</code> belum aktif atau Supabase belum dikonfigurasi. Tidak ada angka tiruan yang ditampilkan.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
          <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">Status Behavior Rules</h2>
          <p className="mt-2 text-sm text-[var(--yh-text-secondary)]">
            Ringkasan aturan perilaku status MiniApp di katalog dan akses langsung.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--yh-border-surface)]">
                  <th className="text-left py-2 font-medium text-[var(--yh-text-primary)]">Status</th>
                  <th className="text-left py-2 font-medium text-[var(--yh-text-primary)]">Katalog Publik</th>
                  <th className="text-left py-2 font-medium text-[var(--yh-text-primary)]">URL Langsung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--yh-border-surface)]">
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">active</td>
                  <td className="py-2 text-green-600 dark:text-green-400"><Check aria-hidden="true" className="inline h-4 w-4" /> Tampil</td>
                  <td className="py-2 text-green-600 dark:text-green-400"><Check aria-hidden="true" className="inline h-4 w-4" /> Boleh</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">hidden</td>
                  <td className="py-2 text-[var(--yh-text-muted)]"><X aria-hidden="true" className="inline h-4 w-4" /> Tidak Tampil</td>
                  <td className="py-2 text-green-600 dark:text-green-400"><Check aria-hidden="true" className="inline h-4 w-4" /> Boleh (jika implemented)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">maintenance</td>
                  <td className="py-2 text-[var(--yh-text-muted)]"><X aria-hidden="true" className="inline h-4 w-4" /> Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400"><X aria-hidden="true" className="inline h-4 w-4" /> Ditolak (404)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">coming-soon</td>
                  <td className="py-2 text-[var(--yh-text-muted)]"><X aria-hidden="true" className="inline h-4 w-4" /> Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400"><X aria-hidden="true" className="inline h-4 w-4" /> Ditolak (404)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">disabled</td>
                  <td className="py-2 text-[var(--yh-text-muted)]"><X aria-hidden="true" className="inline h-4 w-4" /> Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400"><X aria-hidden="true" className="inline h-4 w-4" /> Ditolak (404)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">deprecated</td>
                  <td className="py-2 text-[var(--yh-text-muted)]"><X aria-hidden="true" className="inline h-4 w-4" /> Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400"><X aria-hidden="true" className="inline h-4 w-4" /> Ditolak (404)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">planned</td>
                  <td className="py-2 text-[var(--yh-text-muted)]"><X aria-hidden="true" className="inline h-4 w-4" /> Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400"><X aria-hidden="true" className="inline h-4 w-4" /> Tidak dirender</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}