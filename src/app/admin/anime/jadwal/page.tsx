import Link from "next/link";
import { ANIME_SOURCE_CONFIG } from "@/lib/anime-stream/sources-config";

export const dynamic = "force-dynamic";

function nextRefreshLabel(minutes: number): string {
  const next = new Date(Date.now() + minutes * 60 * 1000);
  return next.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AdminAnimeSchedulePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--yh-text-primary)]">
          Jadwal pembaruan sumber
        </h1>
        <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
          Perkiraan interval penyegaran katalog tiap sumber. Nilai diatur di
          konfigurasi sumber.
        </p>
      </div>

      <div className="overflow-x-auto rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--yh-border-surface)] text-left">
              <th className="py-2 font-medium text-[var(--yh-text-primary)]">Sumber</th>
              <th className="py-2 font-medium text-[var(--yh-text-primary)]">Prioritas</th>
              <th className="py-2 font-medium text-[var(--yh-text-primary)]">Status</th>
              <th className="py-2 font-medium text-[var(--yh-text-primary)]">Interval</th>
              <th className="py-2 font-medium text-[var(--yh-text-primary)]">Perkiraan pembaruan berikutnya</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--yh-border-surface)]">
            {ANIME_SOURCE_CONFIG.map((source) => (
              <tr key={source.id}>
                <td className="py-2 text-[var(--yh-text-primary)]">{source.name}</td>
                <td className="py-2 text-[var(--yh-text-secondary)]">{source.priority}</td>
                <td className="py-2">
                  <span
                    className={`rounded-[var(--yh-radius-pill)] px-2 py-0.5 text-xs font-semibold ${
                      source.enabled
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-[var(--yh-bg-muted)] text-[var(--yh-text-muted)]"
                    }`}
                  >
                    {source.enabled ? "Aktif" : "Nonaktif"}
                  </span>
                </td>
                <td className="py-2 text-[var(--yh-text-secondary)]">{source.refreshMinutes} menit</td>
                <td className="py-2 text-[var(--yh-text-secondary)]">
                  {source.enabled ? nextRefreshLabel(source.refreshMinutes) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Link
        href="/admin/anime"
        className="inline-flex rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3.5 py-2 text-sm font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
      >
        Kembali ke panel AnimeHub
      </Link>
    </div>
  );
}
