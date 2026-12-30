"use client"

import { useEffect, useRef, useState } from "react"

interface Options {
  /** Jarak akar elemen (mis. "0px 0px -10% 0px"). */
  rootMargin?: string
  /** Ambang visibilitas 0..1. */
  threshold?: number
  /** Berhenti mengamati setelah pertama kali terlihat (bawaan true). */
  once?: boolean
}

/**
 * Mendeteksi apakah elemen sudah muncul di layar.
 * Dipakai bersama `.yh-reveal`: set data-revealed={inView}.
 */
export function useInView<T extends HTMLElement = HTMLDivElement>({
  rootMargin = "0px 0px -12% 0px",
  threshold = 0.08,
  once = true,
}: Options = {}) {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    if (typeof IntersectionObserver === "undefined") {
      setInView(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true)
            if (once) observer.disconnect()
          } else if (!once) {
            setInView(false)
          }
        }
      },
      { rootMargin, threshold }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [once, rootMargin, threshold])

  return { ref, inView }
}
