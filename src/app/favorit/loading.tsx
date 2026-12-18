export default function FavoritLoading() {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10" aria-busy="true">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-3">
          <div className="h-9 w-56 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]" />
          <div className="h-5 w-80 max-w-full animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]" />
        </div>
        <div className="grid grid-cols-1 gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6"
            />
          ))}
        </div>
      </div>
    </section>
  )
}
