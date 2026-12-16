"use client"

interface MiniAppErrorProps {
  message?: string
  onRetry?: () => void
}

export default function MiniAppError({
  message = "MiniApp tidak dapat dimuat.",
  onRetry,
}: MiniAppErrorProps) {
  return (
    <div
      role="alert"
      className="rounded-[var(--yh-radius-control)] border border-red-200 bg-red-50/70 p-6 text-center dark:border-red-900/50 dark:bg-red-900/20"
    >
      <p className="text-sm text-red-700 dark:text-red-300">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          Coba Lagi
        </button>
      )}
    </div>
  )
}
