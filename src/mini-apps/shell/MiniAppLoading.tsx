"use client";

export default function MiniAppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat mini-app"
      className="space-y-4 py-4"
    >
      <div className="yh-glass yh-shimmer rounded-3xl p-6" aria-hidden="true">
        <div className="h-4 w-28 rounded-full bg-[var(--yh-bg-muted)]/70" />
        <div className="mt-4 h-8 w-64 max-w-full rounded-lg bg-[var(--yh-bg-muted)]/70" />
        <div className="mt-3 h-4 w-full max-w-md rounded-full bg-[var(--yh-bg-muted)]/60" />
        <div className="mt-5 h-11 w-64 max-w-full rounded-full bg-[var(--yh-bg-muted)]/60" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="yh-glass yh-shimmer space-y-3 rounded-2xl p-4"
          >
            <div className="aspect-[3/4] w-full rounded-xl bg-[var(--yh-bg-muted)]/60" />
            <div className="h-4 w-3/4 rounded-full bg-[var(--yh-bg-muted)]/70" />
            <div className="h-3 w-1/2 rounded-full bg-[var(--yh-bg-muted)]/50" />
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-[var(--yh-text-muted)]">
        Memuat mini-app...
      </p>
    </div>
  );
}
