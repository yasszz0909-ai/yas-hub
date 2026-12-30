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
  DEFAULT_MOTION_ID,
  MOTION_STORAGE_KEY,
  REDUCED_MOTION_ID,
  sanitizeMotionId,
  type MotionStyleId,
} from "@/lib/theme/motion"

interface MotionContextValue {
  motion: MotionStyleId
  setMotion: (motion: MotionStyleId) => void
  mounted: boolean
}

const MotionContext = createContext<MotionContextValue>({
  motion: DEFAULT_MOTION_ID,
  setMotion: () => {},
  mounted: false,
})

/**
 * Menulis `data-motion` ke <html> dan menyimpan pilihan pengguna.
 * Bila sistem meminta gerakan dikurangi, nilai menjadi `reduced`.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [motion, setMotionState] = useState<MotionStyleId>(DEFAULT_MOTION_ID)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    let saved: MotionStyleId | null = null
    try {
      saved = sanitizeMotionId(localStorage.getItem(MOTION_STORAGE_KEY))
    } catch {
      saved = null
    }
    if (saved) setMotionState(saved)
    setMounted(true)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    let media: MediaQueryList | null = null
    try {
      media = window.matchMedia("(prefers-reduced-motion: reduce)")
    } catch {
      media = null
    }

    const apply = () => {
      root.dataset.motion = media?.matches ? REDUCED_MOTION_ID : motion
    }
    apply()
    media?.addEventListener("change", apply)
    return () => media?.removeEventListener("change", apply)
  }, [motion])

  const setMotion = useCallback((next: MotionStyleId) => {
    setMotionState(next)
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, next)
    } catch {
      // Penyimpanan dapat tidak tersedia (mode privat); pilihan tetap berlaku
      // sampai halaman ditutup.
    }
  }, [])

  const value = useMemo(
    () => ({ motion, setMotion, mounted }),
    [motion, setMotion, mounted]
  )

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}

export function useMotion() {
  return useContext(MotionContext)
}
