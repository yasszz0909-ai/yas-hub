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
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors motion-reduce:transition-none ${
                isSelected
                  ? "border-teal-700 bg-brand-teal-50 dark:border-brand-teal-500-dark dark:bg-bg-secondary-dark"
                  : "border-stroke-stroke bg-bg-card-light dark:border-stroke-dark dark:bg-bg-card-dark"
              }`}
            >
              <input
                type="radio"
                name="yas-hub-theme"
                value={option.value}
                checked={isSelected}
                onChange={() => setTheme(option.value)}
                className="mt-1 h-4 w-4 accent-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:accent-teal-300 dark:focus-visible:outline-brand-teal-500-dark"
              />
              <span>
                <span className="block font-medium text-text-primary-light dark:text-text-primary-dark">
                  {option.label}
                </span>
                <span className="mt-1 block text-sm text-text-secondary-light dark:text-text-secondary-dark">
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
