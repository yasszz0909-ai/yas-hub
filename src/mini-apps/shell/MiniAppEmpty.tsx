"use client"

import Link from "next/link"

interface MiniAppEmptyProps {
  message?: string
  href?: string
  label?: string
}

export default function MiniAppEmpty({
  message = "Tidak ada konten yang tersedia.",
  href,
  label,
}: MiniAppEmptyProps) {
  return (
    <div className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-6 text-center">
      <p className="text-sm text-[var(--yh-text-secondary)]">{message}</p>
      {href && label && (
        <Link
          href={href}
          className="mt-4 inline-flex rounded-[var(--yh-radius-control)] text-sm font-medium text-[var(--yh-accent-text)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          {label}
        </Link>
      )}
    </div>
  )
}
