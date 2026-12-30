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
              className={`group flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-left transition-colors motion-reduce:transition-none ${
                isSelected
                  ? "border-teal-700 bg-brand-teal-50 dark:border-brand-teal-500-dark dark:bg-bg-secondary-dark"
                  : "border-stroke-stroke bg-bg-card-light hover:border-teal-700/60 dark:border-stroke-dark dark:bg-bg-card-dark"
              }`}
            >
              <span
                data-motion-preview={style.id}
                aria-hidden="true"
                className="yh-motion-preview flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-bg-secondary-light dark:bg-bg-secondary-dark"
              >
                <span className="yh-reveal block h-7 w-7 rounded bg-teal-600 dark:bg-teal-400" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{style.label}</span>
                <span className="ui-muted mt-0.5 block text-xs leading-snug">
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
