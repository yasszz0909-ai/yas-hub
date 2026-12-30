import Link from "next/link"
import { ArrowLeft, Inbox, SearchX } from "lucide-react"

export default function EmptyState({
  searchQuery,
  selectedCategory,
  hasApps,
  resetHref = "/",
  resetLabel = "Kembali ke Beranda",
}: {
  searchQuery: string
  selectedCategory: string
  hasApps: boolean
  resetHref?: string
  resetLabel?: string
}) {
  const hasSearch = Boolean(searchQuery.trim())
  const hasCategory = selectedCategory !== "Semua"

  const isNoApps = !hasApps
  const isSearchEmpty = hasSearch && !isNoApps

  return (
    <div className="col-span-full flex flex-col items-center justify-center rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-6 py-16 text-center shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--yh-accent-soft)]">
        {isNoApps ? (
          <Inbox aria-hidden="true" className="h-9 w-9 text-[var(--yh-accent-text)]" />
        ) : (
          <SearchX aria-hidden="true" className="h-9 w-9 text-[var(--yh-accent-text)]" />
        )}
      </div>
      <h2 className="mb-2 text-xl font-semibold text-[var(--yh-text-primary)]">
        {isNoApps ? "Belum Ada Mini-App" : "Tidak Ditemukan"}
      </h2>
      <p className="mx-auto mb-8 max-w-sm text-sm text-[var(--yh-text-secondary)]">
        {isNoApps
          ? "Belum ada mini-app yang tersedia di Yas-Hub. Kembali nanti untuk menjelajahi aplikasi baru."
          : isSearchEmpty
          ? hasCategory
            ? `Tidak ada mini-app yang cocok dengan "${searchQuery}" dalam kategori "${selectedCategory}".`
            : `Tidak ada mini-app yang cocok dengan "${searchQuery}".`
          : `Tidak ada mini-app dalam kategori "${selectedCategory}".`}
      </p>
      <Link
        href={resetHref}
        className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2.5 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        <span>{resetLabel}</span>
      </Link>
    </div>
  )
}
