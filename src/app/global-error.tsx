"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">
        <section className="flex min-h-screen items-center justify-center px-4">
          <div
            role="alert"
            className="w-full max-w-md rounded-[var(--yh-radius-card)] border border-red-200 bg-red-50/70 p-8 text-center dark:border-red-900/50 dark:bg-red-900/20"
          >
            <h2 className="mb-2 text-xl font-semibold text-red-700 dark:text-red-300">
              Terjadi kesalahan
            </h2>
            <p className="mb-6 text-sm text-red-600 dark:text-red-400">
              Aplikasi tidak dapat dimuat. Silakan muat ulang.
            </p>
            <button
              type="button"
              onClick={reset}
              className="inline-flex rounded-[var(--yh-radius-control)] bg-[#14b8a6] px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90"
            >
              Muat Ulang
            </button>
          </div>
        </section>
      </body>
    </html>
  );
}
