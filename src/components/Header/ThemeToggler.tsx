"use client"

import { useTheme } from "@/app/providers"
import { useSkin } from "@/components/skins/SkinProvider"

const ThemeToggler = () => {
  const { setTheme, resolvedTheme, mounted: themeMounted } = useTheme()
  const { skin, activePreset, setSkin, mounted: skinMounted } = useSkin()

  const mounted = themeMounted || skinMounted
  const isDark = !mounted
    ? false
    : activePreset
      ? activePreset.colorScheme === "dark"
      : resolvedTheme === "dark"

  const handleToggle = () => {
    if (skin !== null && activePreset) {
      // In Multi-Skin mode, switch cleanly to the counterpart preset so contrast stays valid
      setSkin(activePreset.colorScheme === "dark" ? "clean" : "glass")
      return
    }
    setTheme(isDark ? "light" : "dark")
  }

  return (
    <button
      type="button"
      aria-label={
        !mounted
          ? "Ubah tema tampilan"
          : isDark
            ? "Beralih ke tema terang"
            : "Beralih ke tema gelap"
      }
      aria-pressed={isDark}
      onClick={handleToggle}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full p-2 text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] md:h-10 md:w-10"
    >
      {!isDark ? (
        <svg viewBox="0 0 23 23" className="h-5 w-5 stroke-current md:h-6 md:w-6" fill="none" aria-hidden="true">
          <path d="M9.55078 1.5C5.80078 1.5 1.30078 5.25 1.30078 11.25C1.30078 17.25 5.80078 21.75 11.8008 21.75C17.8008 21.75 21.5508 17.25 21.5508 13.5C13.3008 18.75 4.30078 9.75 9.55078 1.5Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 stroke-current md:h-6 md:w-6" aria-hidden="true">
          <circle cx="12" cy="12" r="4" strokeWidth="2" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </button>
  )
}

export default ThemeToggler
