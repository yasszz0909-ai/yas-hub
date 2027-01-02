"use client"

import { useTheme } from "@/app/providers"

const themeOptions: {
  value: "light" | "dark" | "system"
  label: string
  description: string
}[] = [
  {
    value: "light",
    label: "Terang",
    description: "Gunakan tampilan terang.",
  },
  {
    value: "dark",
    label: "Gelap",
    description: "Gunakan tampilan gelap.",
  },
  {
    value: "system",
    label: "Sistem",
    description: "Ikuti preferensi perangkat.",
  },
]

export default function ThemePreference() {
  const { theme, setTheme } = useTheme()

  return (
    <fieldset>
      <legend className="sr-only">Pilih tema Yas-Hub</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {themeOptions.map((option) => {
          const isSelected = theme === option.value

          return (
            <label
              key={option.value}
              className={`flex cursor-pointer items-start gap-3 rounded-[var(--yh-radius-control)] border p-4 transition-colors motion-reduce:transition-none ${
                isSelected
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                  : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
              }`}
            >
              <input
                type="radio"
                name="yas-hub-theme"
                value={option.value}
                checked={isSelected}
                onChange={() => setTheme(option.value)}
                className="mt-1 h-4 w-4 accent-[var(--yh-accent)]"
              />
              <span>
                <span className="block text-sm font-medium text-[var(--yh-text-primary)]">
                  {option.label}
                </span>
                <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
                  {option.description}
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
