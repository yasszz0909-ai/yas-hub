"use client";

export default function MiniAppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat mini-app"
      className="space-y-4 py-4"
    >
      <div className="flex flex-wrap gap-2">
        <div className="h-9 w-24 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]" />
        <div className="h-9 w-24 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]" />
        <div className="h-9 w-20 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-44 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]/70" />
        <div className="h-44 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]/70" />
      </div>
      <p className="text-center text-xs text-[var(--yh-text-muted)]">
        Memuat mini-app...
      </p>
    </div>
  );
}
