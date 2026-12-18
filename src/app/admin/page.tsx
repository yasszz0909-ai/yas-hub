import { createClient } from "@/lib/supabase/server";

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

export default async function AdminOverview() {
  const supabase = await createClient();

  // Fetch stats in parallel
  const [{ data: allApps, error: appsError }] = await Promise.all([
    supabase.from("mini_apps").select("availability_status, implementation_status"),
  ]);

  if (appsError) {
    console.error("Error fetching admin stats:", appsError);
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
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className={`rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] ${stat.color}`}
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
            <a
              href="/admin/mini-apps?new=true"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
            >
              Tambah MiniApp Baru
            </a>
            <a
              href="/admin/mini-apps"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Kelola Semua MiniApp
            </a>
            <a
              href="/admin/audit-logs"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            >
              Lihat Audit Logs
            </a>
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
                  <td className="py-2 text-green-600 dark:text-green-400">✅ Tampil</td>
                  <td className="py-2 text-green-600 dark:text-green-400">✅ Boleh</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">hidden</td>
                  <td className="py-2 text-[var(--yh-text-muted)]">❌ Tidak Tampil</td>
                  <td className="py-2 text-green-600 dark:text-green-400">✅ Boleh (jika implemented)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">maintenance</td>
                  <td className="py-2 text-[var(--yh-text-muted)]">❌ Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400">❌ Ditolak (404)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">coming-soon</td>
                  <td className="py-2 text-[var(--yh-text-muted)]">❌ Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400">❌ Ditolak (404)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">disabled</td>
                  <td className="py-2 text-[var(--yh-text-muted)]">❌ Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400">❌ Ditolak (404)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">deprecated</td>
                  <td className="py-2 text-[var(--yh-text-muted)]">❌ Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400">❌ Ditolak (404)</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-[var(--yh-text-primary)]">planned</td>
                  <td className="py-2 text-[var(--yh-text-muted)]">❌ Tidak Tampil</td>
                  <td className="py-2 text-red-600 dark:text-red-400">❌ Tidak dirender</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}