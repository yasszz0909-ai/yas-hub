import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Status Katalog AnimeHub",
  description:
    "Halaman internal admin: ringkasan publikasi, antrean, dan kesehatan sumber.",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

const REPORT_URL =
  "https://raw.githubusercontent.com/yasszz0909-ai/AnimeData/reports/status/animehub-status.json"

interface PerSourceRow {
  source_key: string
  anime_sources: number
  detailed: number
  playable: number
  hidden: number
  no_episodes: number
}

interface HiddenReason {
  reason: string
  n: number
}

interface SourceHealthRow {
  source_key: string
  done: number
  failed: number
  retrying: number
}

interface StatusReport {
  generatedAt: string
  publication: Record<string, number>
  perSource: PerSourceRow[]
  hiddenReasons: HiddenReason[]
  windowHours?: number
  sourceHealth?: SourceHealthRow[]
}

async function loadReport(): Promise<StatusReport | null> {
  try {
    const response = await fetch(REPORT_URL, { next: { revalidate: 300 } })
    if (!response.ok) return null
    return (await response.json()) as StatusReport
  } catch {
    return null
  }
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value)
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

function formatAgo(value: string): string {
  const time = new Date(value).getTime()
  if (!Number.isFinite(time)) return ""
  const minutes = Math.max(0, Math.round((Date.now() - time) / 60_000))
  if (minutes < 1) return "baru saja"
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours} jam lalu`
  return `${Math.round(hours / 24)} hari lalu`
}

export default async function StatusPage() {
  const report = await loadReport()

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <p className="ui-muted mb-2 text-xs font-semibold">Yas-Hub</p>
          <h1 className="ui-heading mb-2 text-3xl font-bold sm:text-4xl">
            Status Katalog AnimeHub
          </h1>
          <p className="ui-muted max-w-2xl">
            Diperbarui otomatis oleh kolektor AnimeData di GitHub.
          </p>
        </header>

        {report ? (
          <>
            <p className="ui-muted mb-6 text-xs">
              Terakhir diperbarui: {formatDate(report.generatedAt)}
              {formatAgo(report.generatedAt) ? ` (${formatAgo(report.generatedAt)})` : ""}
            </p>

            <div className="mb-8 grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["PLAYABLE", "Bisa ditonton"],
                  ["HIDDEN", "Masih dilengkapi"],
                  ["COMING_SOON", "Segera rilis"],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5"
                >
                  <p className="ui-muted text-xs font-semibold uppercase tracking-wide">
                    {label}
                  </p>
                  <p className="mt-1 text-3xl font-bold text-[var(--yh-accent)]">
                    {formatNumber(report.publication[key] ?? 0)}
                  </p>
                </div>
              ))}
            </div>

            <h2 className="ui-heading mb-3 text-lg font-semibold">
              Per sumber
            </h2>
            <div className="mb-8 overflow-x-auto rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]">
              <table className="w-full text-left text-sm">
                <thead className="ui-muted text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Sumber</th>
                    <th className="px-4 py-3 text-right">Judul</th>
                    <th className="px-4 py-3 text-right">Detail</th>
                    <th className="px-4 py-3 text-right">Playable</th>
                    <th className="px-4 py-3 text-right">Tersembunyi</th>
                  </tr>
                </thead>
                <tbody>
                  {report.perSource.map((row) => (
                    <tr
                      key={row.source_key}
                      className="border-t border-[var(--yh-border-surface)]"
                    >
                      <td className="px-4 py-3 font-semibold capitalize">
                        {row.source_key}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatNumber(row.anime_sources)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatNumber(row.detailed)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatNumber(row.playable)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatNumber(row.hidden)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {report.sourceHealth && report.sourceHealth.length > 0 ? (
              <>
                <h2 className="ui-heading mb-3 text-lg font-semibold">
                  Kesehatan sumber ({report.windowHours ?? 3} jam terakhir)
                </h2>
                <div className="mb-8 overflow-x-auto rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]">
                  <table className="w-full text-left text-sm">
                    <thead className="ui-muted text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Sumber</th>
                        <th className="px-4 py-3 text-right">Selesai</th>
                        <th className="px-4 py-3 text-right">Gagal</th>
                        <th className="px-4 py-3 text-right">Coba lagi</th>
                        <th className="px-4 py-3 text-right">Sukses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.sourceHealth.map((row) => {
                        const total = row.done + row.failed
                        const rate =
                          total > 0 ? Math.round((row.done / total) * 100) : null
                        return (
                          <tr
                            key={row.source_key}
                            className="border-t border-[var(--yh-border-surface)]"
                          >
                            <td className="px-4 py-3 font-semibold capitalize">
                              {row.source_key}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {formatNumber(row.done)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {formatNumber(row.failed)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {formatNumber(row.retrying)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {rate === null ? "–" : `${rate}%`}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : null}

            <h2 className="ui-heading mb-3 text-lg font-semibold">
              Alasan belum tampil
            </h2>
            <ul className="mb-8 space-y-2">
              {report.hiddenReasons.map((item) => (
                <li
                  key={item.reason}
                  className="flex items-center justify-between rounded-xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-3 text-sm"
                >
                  <span className="capitalize">{item.reason}</span>
                  <span className="font-semibold">{formatNumber(item.n)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="ui-muted">Laporan status belum dapat dimuat.</p>
        )}

        <Link
          href="/apps/anime-hub"
          className="inline-flex items-center gap-2 rounded-full bg-[var(--yh-accent)] px-4 py-2 text-sm font-semibold text-white"
        >
          Buka AnimeHub
        </Link>
      </div>
    </section>
  )
}
