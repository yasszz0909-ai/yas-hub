"use client"

export default function MiniAppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <div
        aria-hidden="true"
        className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[var(--yh-border-strong)] border-t-[var(--yh-accent)]"
      />
      <p className="text-sm text-[var(--yh-text-secondary)]">
        Memuat mini-app...
      </p>
    </div>
  )
}
