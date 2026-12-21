"use client";

import { useEffect } from "react";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="rounded-[var(--yh-radius-card)] border border-red-200 bg-red-50/70 p-8 text-center dark:border-red-900/50 dark:bg-red-900/20"
        >
          <h2 className="mb-2 text-xl font-semibold text-red-700 dark:text-red-300">
            Terjadi kesalahan
          </h2>
          <p className="mb-6 text-sm text-red-600 dark:text-red-400">
            Halaman ini tidak dapat dimuat. Silakan coba lagi.
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    </section>
  );
}
