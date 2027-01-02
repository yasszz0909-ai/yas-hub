"use client"

import { useMotion } from "@/components/MotionProvider"
import { MOTION_STYLES } from "@/lib/theme/motion"

export default function MotionPreference() {
  const { motion, setMotion, mounted } = useMotion()

  return (
    <fieldset>
      <legend className="sr-only">Pilih gaya animasi Yas-Hub</legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MOTION_STYLES.map((style) => {
          const isSelected = mounted && motion === style.id

          return (
            <button
              key={style.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setMotion(style.id)}
              className={`group flex cursor-pointer items-start gap-3 rounded-[var(--yh-radius-control)] border p-3 text-left transition-colors motion-reduce:transition-none ${
                isSelected
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                  : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
              }`}
            >
              <span
                data-motion-preview={style.id}
                aria-hidden="true"
                className="yh-motion-preview flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-primary)]/60"
              >
                <span className="yh-reveal block h-7 w-7 rounded bg-[var(--yh-accent)]" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[var(--yh-text-primary)]">
                  {style.label}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-[var(--yh-text-secondary)]">
                  {style.description}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="ui-muted mt-3 text-xs">
        Sedikit bergerak saat kursor atau fokus menyentuh kartu. Bila sistem Anda
        memilih &ldquo;gerakan dikurangi&rdquo;, semua animasi dimatikan otomatis.
      </p>
    </fieldset>
  )
}
