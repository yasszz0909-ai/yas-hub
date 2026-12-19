export default function AnimeSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat daftar anime"
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40"
        >
          <div className="aspect-[2/3] w-full animate-pulse bg-[var(--yh-bg-muted)]" />
          <div className="space-y-2 p-3">
            <div className="h-3.5 w-4/5 animate-pulse rounded bg-[var(--yh-bg-muted)]" />
            <div className="h-3 w-2/5 animate-pulse rounded bg-[var(--yh-bg-muted)]" />
          </div>
        </div>
      ))}
      <span className="sr-only">Memuat anime...</span>
    </div>
  );
}

export function AnimeDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Memuat detail anime" className="space-y-6">
      <div className="h-8 w-32 animate-pulse rounded bg-[var(--yh-bg-muted)]" />
      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <div className="aspect-[2/3] w-full animate-pulse rounded-[var(--yh-radius-card)] bg-[var(--yh-bg-muted)]" />
        <div className="space-y-3">
          <div className="h-7 w-3/4 animate-pulse rounded bg-[var(--yh-bg-muted)]" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--yh-bg-muted)]" />
          <div className="h-4 w-full animate-pulse rounded bg-[var(--yh-bg-muted)]" />
          <div className="h-4 w-full animate-pulse rounded bg-[var(--yh-bg-muted)]" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--yh-bg-muted)]" />
        </div>
      </div>
      <span className="sr-only">Memuat detail...</span>
    </div>
  );
}
