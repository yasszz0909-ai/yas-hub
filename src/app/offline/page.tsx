import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <section className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-center shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
          <WifiOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[var(--yh-text-primary)]">
            Anda Sedang Offline
          </h1>
          <p className="text-sm leading-relaxed text-[var(--yh-text-secondary)]">
            Koneksi internet sedang terputus. Halaman yang sudah pernah dibuka dan MiniApp lokal seperti File Converter atau QR Generator tetap dapat diakses dari cache perangkat.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
          <Link
            href="/apps"
            className="inline-flex min-h-[44px] items-center rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)]"
          >
            Buka MiniApp
          </Link>
        </div>
      </div>
    </section>
  );
}
