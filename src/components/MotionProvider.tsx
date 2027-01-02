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
  DEFAULT_MOTION_GAIN,
  DEFAULT_MOTION_ID,
  MOTION_GAIN_STORAGE_KEY,
  MOTION_STORAGE_KEY,
  REDUCED_MOTION_ID,
  sanitizeMotionGain,
  sanitizeMotionId,
  type MotionGainId,
  type MotionStyleId,
} from "@/lib/theme/motion"

interface MotionContextValue {
  motion: MotionStyleId
  setMotion: (motion: MotionStyleId) => void
  gain: MotionGainId
  setGain: (gain: MotionGainId) => void
  mounted: boolean
}

const MotionContext = createContext<MotionContextValue>({
  motion: DEFAULT_MOTION_ID,
  setMotion: () => {},
  gain: DEFAULT_MOTION_GAIN,
  setGain: () => {},
  mounted: false,
})

/**
 * Menulis `data-motion` ke <html> dan menyimpan pilihan pengguna.
 * Bila sistem meminta gerakan dikurangi, nilai menjadi `reduced`.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [motion, setMotionState] = useState<MotionStyleId>(DEFAULT_MOTION_ID)
  const [gain, setGainState] = useState<MotionGainId>(DEFAULT_MOTION_GAIN)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    let saved: MotionStyleId | null = null
    let savedGain: MotionGainId | null = null
    try {
      saved = sanitizeMotionId(localStorage.getItem(MOTION_STORAGE_KEY))
      savedGain = sanitizeMotionGain(localStorage.getItem(MOTION_GAIN_STORAGE_KEY))
    } catch {
      saved = null
    }
    if (saved) setMotionState(saved)
    if (savedGain) setGainState(savedGain)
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
      root.dataset.motionGain = gain
    }
    apply()
    media?.addEventListener("change", apply)
    return () => media?.removeEventListener("change", apply)
  }, [motion, gain])

  const setMotion = useCallback((next: MotionStyleId) => {
    setMotionState(next)
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, next)
    } catch {
      // Penyimpanan dapat tidak tersedia (mode privat); pilihan tetap berlaku
      // sampai halaman ditutup.
    }
  }, [])

  const setGain = useCallback((next: MotionGainId) => {
    setGainState(next)
    try {
      localStorage.setItem(MOTION_GAIN_STORAGE_KEY, next)
    } catch {
      // Sama seperti di atas.
    }
  }, [])

  const value = useMemo(
    () => ({ motion, setMotion, gain, setGain, mounted }),
    [motion, setMotion, gain, setGain, mounted]
  )

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}

export function useMotion() {
  return useContext(MotionContext)
}
