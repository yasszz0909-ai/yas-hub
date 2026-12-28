import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import MiniAppLoading from "./MiniAppLoading"
import MiniAppError from "./MiniAppError"

interface MiniAppShellProps {
  title: string
  description: string
  category?: string
  version?: string
  children?: React.ReactNode
  backHref?: string
  backLabel?: string
  loading?: boolean
  error?: string | null
  wide?: boolean
  hideHeader?: boolean
  hideFooter?: boolean
}

export default function MiniAppShell({
  title,
  description,
  category,
  version,
  children,
  backHref = "/apps",
  backLabel = "Mini-App",
  loading,
  error,
  wide = false,
  hideHeader = false,
  hideFooter = false,
}: MiniAppShellProps) {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div
        className={`mx-auto w-full px-4 sm:px-6 lg:px-8 ${wide ? "max-w-7xl" : "max-w-6xl"}`}
      >
        <div className="mb-4">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali
          </Link>
        </div>

        {!hideHeader && (
          <header className="mb-6 max-w-3xl">
            {(category || version) && (
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {category && (
                  <span className="inline-block rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
                    {category}
                  </span>
                )}
                {version && (
                  <span className="inline-flex items-center gap-1 rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-3 py-1 text-xs font-medium text-[var(--yh-text-muted)]">
                    <span aria-hidden="true">v</span>
                    <span>{version}</span>
                  </span>
                )}
              </div>
            )}
            <h1 className="text-2xl font-bold text-[var(--yh-text-primary)] sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mt-1 text-sm leading-relaxed text-[var(--yh-text-secondary)]">
                {description}
              </p>
            )}
          </header>
        )}

        <div className="space-y-6">
          {loading ? (
            <MiniAppLoading />
          ) : error ? (
            <MiniAppError message={error} />
          ) : (
            children
          )}
        </div>

        {!hideFooter && (
          <div className="mt-8 flex items-center">
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              <span aria-hidden="true">←</span>
              <span>Kembali ke Katalog {backLabel}</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
