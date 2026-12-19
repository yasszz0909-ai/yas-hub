"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone, WifiOff, X } from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "./usePWAInstall";

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Ignore registration failure in restricted environments
    });
  }, []);

  return null;
}

export function PWAInstallButton({
  compact = false,
  fullWidth = false,
}: {
  compact?: boolean;
  fullWidth?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Pasang aplikasi Yas-Hub"
        title="Pasang Yas-Hub sebagai aplikasi"
        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/40 bg-[var(--yh-accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--yh-accent-text)] transition-colors hover:bg-[var(--yh-btn-primary-bg)] hover:text-[var(--yh-btn-primary-fg)] whitespace-nowrap shrink-0 ${
          fullWidth ? "w-full min-h-[40px]" : "min-h-[36px]"
        }`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className={compact ? "hidden sm:inline" : ""}>Pasang App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Panduan pasang aplikasi di iOS"
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/70 px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] whitespace-nowrap shrink-0 ${
            fullWidth ? "w-full min-h-[40px]" : "min-h-[36px]"
          }`}
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className={compact ? "hidden sm:inline" : ""}>Pasang App</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-strong)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card-hover)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="ios-install-title"
                  className="text-base font-bold text-[var(--yh-text-primary)]"
                >
                  Pasang Yas-Hub di iPhone / iPad
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--yh-radius-control)] text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[var(--yh-text-secondary)]">
                <li className="flex items-center gap-2">
                  <Share className="h-4 w-4 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
                  <span>
                    Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah Safari.
                  </span>
                </li>
                <li>
                  2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong> (Add to Home Screen).
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[44px] w-full cursor-pointer rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)]"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-amber-500/40 bg-amber-500/95 px-3.5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-sm lg:bottom-4"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Mode Offline — Data cache & MiniApp lokal aktif</span>
    </div>
  );
}
