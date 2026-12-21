import Skeleton from "@/components/Common/Skeleton";

export default function RootLoading() {
  return (
    <section
      className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="space-y-3">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-5 w-80 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-52" rounded="lg" />
          ))}
        </div>
      </div>
    </section>
  );
}
