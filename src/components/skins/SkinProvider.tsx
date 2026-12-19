"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  DEFAULT_SKIN,
  getSkinPreset,
  isValidSkinId,
  SKIN_STORAGE_KEY,
  type SkinId,
  type SkinPreset,
} from "@/lib/skins/config"

export const SKIN_CUSTOM_VALUE = "custom"
export const SKIN_CHANGE_EVENT = "yh-skin-change"

interface SkinContextValue {
  skin: SkinId | null
  activePreset: SkinPreset | null
  setSkin: (next: SkinId) => void
  clearSkin: () => void
  resetSkin: () => void
  mounted: boolean
}

const SkinContext = createContext<SkinContextValue>({
  skin: DEFAULT_SKIN,
  activePreset: getSkinPreset(DEFAULT_SKIN),
  setSkin: () => {},
  clearSkin: () => {},
  resetSkin: () => {},
  mounted: false,
})

function applySkinToDocument(skin: SkinId | null) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  if (!skin) {
    root.removeAttribute("data-skin")
    return
  }
  const preset = getSkinPreset(skin)
  root.dataset.skin = skin
  root.classList.remove("light", "dark")
  root.classList.add(preset.colorScheme)
}

function readStoredSkin(): SkinId | null {
  if (typeof window === "undefined") return DEFAULT_SKIN
  try {
    const raw = window.localStorage.getItem(SKIN_STORAGE_KEY)
    if (raw === SKIN_CUSTOM_VALUE) return null
    if (isValidSkinId(raw)) return raw
  } catch {
    // Ignore storage access errors
  }
  const attr = document.documentElement.dataset.skin
  return isValidSkinId(attr) ? attr : DEFAULT_SKIN
}

export function SkinProvider({ children }: { children: ReactNode }) {
  const [skin, setSkinState] = useState<SkinId | null>(DEFAULT_SKIN)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const initial = readStoredSkin()
    applySkinToDocument(initial)
    const timer = window.setTimeout(() => {
      setSkinState(initial)
      setMounted(true)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== SKIN_STORAGE_KEY) return
      const next =
        event.newValue === SKIN_CUSTOM_VALUE
          ? null
          : isValidSkinId(event.newValue)
            ? event.newValue
            : DEFAULT_SKIN
      applySkinToDocument(next)
      setSkinState(next)
    }

    const handleCustomEvent = (event: Event) => {
      const detail = (event as CustomEvent<SkinId | null>).detail
      const next = detail === null ? null : isValidSkinId(detail) ? detail : DEFAULT_SKIN
      setSkinState(next)
    }

    window.addEventListener("storage", handleStorage)
    window.addEventListener(SKIN_CHANGE_EVENT, handleCustomEvent)
    return () => {
      window.removeEventListener("storage", handleStorage)
      window.removeEventListener(SKIN_CHANGE_EVENT, handleCustomEvent)
    }
  }, [])

  const setSkin = useCallback((next: SkinId) => {
    if (!isValidSkinId(next)) return
    setSkinState(next)
    applySkinToDocument(next)
    try {
      window.localStorage.setItem(SKIN_STORAGE_KEY, next)
    } catch {
      // Ignore storage write failure
    }
    window.dispatchEvent(new CustomEvent(SKIN_CHANGE_EVENT, { detail: next }))
  }, [])

  const clearSkin = useCallback(() => {
    setSkinState(null)
    applySkinToDocument(null)
    try {
      window.localStorage.setItem(SKIN_STORAGE_KEY, SKIN_CUSTOM_VALUE)
    } catch {
      // Ignore storage write failure
    }
    window.dispatchEvent(new CustomEvent(SKIN_CHANGE_EVENT, { detail: null }))
  }, [])

  const resetSkin = useCallback(() => {
    setSkin(DEFAULT_SKIN)
  }, [setSkin])

  const value = useMemo<SkinContextValue>(
    () => ({
      skin,
      activePreset: skin ? getSkinPreset(skin) : null,
      setSkin,
      clearSkin,
      resetSkin,
      mounted,
    }),
    [skin, setSkin, clearSkin, resetSkin, mounted]
  )

  return <SkinContext.Provider value={value}>{children}</SkinContext.Provider>
}

export function useSkin() {
  const context = useContext(SkinContext)
  if (!context) {
    throw new Error("useSkin must be used within a SkinProvider")
  }
  return context
}
