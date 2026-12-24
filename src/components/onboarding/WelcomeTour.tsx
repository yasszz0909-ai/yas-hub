"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Heart, Sparkles, X } from "lucide-react";

const TOUR_STORAGE_KEY = "yas-hub:welcome-tour:v1";
const TOTAL_STEPS = 3;

export default function WelcomeTour() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(TOUR_STORAGE_KEY) === "done") return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  const finish = () => {
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "done");
    } catch {
      // Abaikan bila penyimpanan diblokir.
    }
    setVisible(false);
  };

  if (!visible) return null;

  const steps = [
    {
      icon: <Compass className="h-6 w-6" aria-hidden="true" />,
      title: "Jelajahi MiniApp",
      body: "Semua alat dan permainan ada di katalog MiniApp. Gunakan pencarian untuk menemukannya cepat.",
      action: { href: "/apps", label: "Buka katalog" },
    },
    {
      icon: <Heart className="h-6 w-6" aria-hidden="true" />,
      title: "Simpan favorit",
      body: "Tekan ikon hati pada kartu MiniApp. Favorit tersimpan di akun dan bisa diurungkan setelah dihapus.",
      action: { href: "/favorit", label: "Lihat favorit" },
    },
    {
      icon: <Sparkles className="h-6 w-6" aria-hidden="true" />,
      title: "Atur tampilan",
      body: "Ubah warna, gaya, dan ukuran maskot di Pengaturan. Semua pilihan tersimpan di perangkat ini.",
      action: { href: "/pengaturan", label: "Buka pengaturan" },
    },
  ];

  const current = steps[step];
  const isLast = step === TOTAL_STEPS - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-tour-title"
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
    >
      <div className="w-full max-w-md rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)]">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
            {current.icon}
          </span>
          <button
            type="button"
            onClick={finish}
            aria-label="Lewati tur pengenalan"
            className="rounded p-1 text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2
          id="welcome-tour-title"
          className="mt-4 text-lg font-bold text-[var(--yh-text-primary)]"
        >
          {current.title}
        </h2>
        <p className="mt-1.5 text-sm text-[var(--yh-text-secondary)]">{current.body}</p>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-label={`Langkah ${step + 1} dari ${TOTAL_STEPS}`}>
            {steps.map((_, index) => (
              <span
                key={index}
                className={`h-1.5 w-6 rounded-full ${
                  index === step ? "bg-[var(--yh-accent)]" : "bg-[var(--yh-bg-muted)]"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((value) => Math.max(0, value - 1))}
                className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-xs font-medium text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
              >
                Kembali
              </button>
            )}
            <Link
              href={current.action.href}
              onClick={finish}
              className="text-xs font-medium text-[var(--yh-accent-text)] underline-offset-2 hover:underline"
            >
              {current.action.label}
            </Link>
            <button
              type="button"
              onClick={() => (isLast ? finish() : setStep((value) => value + 1))}
              className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--yh-btn-primary-fg)]"
            >
              {isLast ? "Selesai" : "Lanjut"}
              {!isLast && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
