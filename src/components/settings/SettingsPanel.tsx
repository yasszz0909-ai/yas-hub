import type { ReactNode } from "react";

/**
 * Kartu pembungkus satu bagian Pengaturan. Dipakai bersama oleh semua bagian
 * agar tidak ada lagi campuran kartu-besar / tombol-kecil / tanpa-pembungkus.
 */
export default function SettingsPanel({
  id,
  title,
  description,
  icon,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
    >
      <div className="mb-4 flex items-start gap-3">
        {icon ? (
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
          >
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h2
            id={id}
            className="text-base font-semibold text-[var(--yh-text-primary)]"
          >
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}
