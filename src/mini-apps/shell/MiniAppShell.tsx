import Link from "next/link"
import SectionTitle from "@/components/Common/SectionTitle"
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
}: MiniAppShellProps) {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex flex-wrap items-center gap-2 text-sm"
        >
          <Link
            href="/"
            className="text-[var(--yh-text-secondary)] transition-colors hover:text-[var(--yh-accent-text)]"
          >
            Beranda
          </Link>
          <span aria-hidden="true" className="text-[var(--yh-text-muted)]">
            /
          </span>
          <Link
            href={backHref}
            className="text-[var(--yh-text-secondary)] transition-colors hover:text-[var(--yh-accent-text)]"
          >
            {backLabel}
          </Link>
          <span aria-hidden="true" className="text-[var(--yh-text-muted)]">
            /
          </span>
          <span className="font-medium text-[var(--yh-accent-text)]" aria-current="page">
            {title}
          </span>
        </nav>

        <div className="mx-auto">
          <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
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
          <SectionTitle
            title={title}
            paragraph={description}
            center
            width="640px"
            mb="32px"
            as="h1"
          />

          <div className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-8">
            {loading ? (
              <MiniAppLoading />
            ) : error ? (
              <MiniAppError message={error} />
            ) : (
              children
            )}
          </div>

          <div className="mt-8 flex items-center">
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              <span aria-hidden="true">←</span>
              <span>Kembali ke Katalog {backLabel}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}