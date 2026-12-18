export default function AppsCatalogLoading() {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10" aria-busy="true">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-xl space-y-3 text-center">
          <div className="mx-auto h-9 w-64 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]" />
          <div className="mx-auto h-5 w-96 max-w-full animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]" />
        </div>
        <div className="mx-auto mb-8 h-12 max-w-xl animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-muted)]" />
        <div className="grid grid-cols-1 gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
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
