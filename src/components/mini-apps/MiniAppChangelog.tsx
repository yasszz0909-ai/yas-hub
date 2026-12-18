import { History, ExternalLink, AlertTriangle } from "lucide-react"
import type { MiniAppChangelogEntry, MiniAppSourceAttribution } from "@/mini-apps/types"

export default function MiniAppChangelog({
  version,
  changelog,
  sourceAttribution,
}: {
  version: string
  changelog?: MiniAppChangelogEntry[]
  sourceAttribution?: MiniAppSourceAttribution
}) {
  const hasChangelog = Boolean(changelog && changelog.length > 0)
  const hasAttribution = Boolean(sourceAttribution?.name)

  if (!hasChangelog && !hasAttribution) return null

  return (
    <section
      aria-labelledby="changelog-heading"
      className="mt-6 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
          <h2
            id="changelog-heading"
            className="text-base font-semibold text-[var(--yh-text-primary)]"
          >
            Riwayat Versi & Atribusi
          </h2>
        </div>
        <span className="rounded-full bg-[var(--yh-accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--yh-accent-text)]">
          v{version}
        </span>
      </div>

      {hasChangelog && (
        <ol className="space-y-4">
          {changelog!.map((entry) => (
            <li
              key={entry.version}
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-3.5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold text-[var(--yh-text-primary)]">
                  v{entry.version}
                </span>
                <span className="text-xs text-[var(--yh-text-muted)]">{entry.date}</span>
                {entry.breaking && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    Breaking Change
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm font-medium text-[var(--yh-text-primary)]">
                {entry.summary}
              </p>
              {entry.changes.length > 0 && (
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[var(--yh-text-secondary)]">
                  {entry.changes.map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}

      {hasAttribution && sourceAttribution && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--yh-border-surface)] pt-3 text-xs text-[var(--yh-text-secondary)]">
          <span>
            Sumber: <strong className="text-[var(--yh-text-primary)]">{sourceAttribution.name}</strong>
            {sourceAttribution.license ? ` (${sourceAttribution.license})` : ""}
          </span>
          {sourceAttribution.url && /^https?:\/\//i.test(sourceAttribution.url) && (
            <a
              href={sourceAttribution.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--yh-accent-text)] hover:underline"
            >
              Lihat sumber
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </section>
  )
}
