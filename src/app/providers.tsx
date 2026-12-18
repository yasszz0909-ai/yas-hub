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
import { useRouter } from "next/navigation"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { Session, User } from "@supabase/supabase-js"
import {
  APPEARANCE_STORAGE_KEY,
  DEFAULT_APPEARANCE,
  LEGACY_THEME_STORAGE_KEY,
  sanitizeAppearance,
  type AccentColor,
  type AnimationMode,
  type AppearancePreferences,
  type ColorMode,
  type InterfaceDensity,
  type UiStyle,
} from "@/lib/appearance/config"

type Theme = ColorMode

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  resolvedTheme: "light" | "dark"
  mounted: boolean
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "system",
  setTheme: () => {},
  resolvedTheme: "light",
  mounted: false,
})

interface AppearanceContextType {
  appearance: AppearancePreferences
  resolvedTheme: "light" | "dark"
  mounted: boolean
  setColorMode: (colorMode: ColorMode) => void
  setUiStyle: (uiStyle: UiStyle) => void
  setAccentColor: (accentColor: AccentColor) => void
  setDensity: (density: InterfaceDensity) => void
  setAnimation: (animation: AnimationMode) => void
  resetAppearance: () => void
}

const AppearanceContext = createContext<AppearanceContextType>({
  appearance: DEFAULT_APPEARANCE,
  resolvedTheme: "light",
  mounted: false,
  setColorMode: () => {},
  setUiStyle: () => {},
  setAccentColor: () => {},
  setDensity: () => {},
  setAnimation: () => {},
  resetAppearance: () => {},
})

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  authError: string | null
  isAdmin: boolean
  adminCheckLoading: boolean
  signOut: () => Promise<{ error: string | null }>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  authError: null,
  isAdmin: false,
  adminCheckLoading: false,
  signOut: async () => ({ error: "Fungsi autentikasi belum tersedia." }),
})

function readStoredAppearance(): AppearancePreferences {
  try {
    const rawJson = localStorage.getItem(APPEARANCE_STORAGE_KEY)
    if (rawJson) {
      return sanitizeAppearance(JSON.parse(rawJson))
    }
    const legacyTheme = localStorage.getItem(LEGACY_THEME_STORAGE_KEY)
    if (
      legacyTheme === "light" ||
      legacyTheme === "dark" ||
      legacyTheme === "system"
    ) {
      return sanitizeAppearance({ colorMode: legacyTheme })
    }
  } catch {
    // localStorage may be blocked or contain malformed JSON; fall back safely.
  }
  return { ...DEFAULT_APPEARANCE }
}

function persistAppearance(prefs: AppearancePreferences): void {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(prefs))
    localStorage.setItem(LEGACY_THEME_STORAGE_KEY, prefs.colorMode)
  } catch {
    // Ignore storage write failures when storage is unavailable.
  }
}

function applyAppearanceToDocument(
  prefs: AppearancePreferences,
  resolved: "light" | "dark",
  attribute: string
): void {
  const html = document.documentElement
  if (attribute === "class") {
    html.classList.remove("light", "dark")
    html.classList.add(resolved)
  } else if (resolved === "dark") {
    html.setAttribute(attribute, "dark")
  } else {
    html.removeAttribute(attribute)
  }

  html.dataset.uiStyle = prefs.uiStyle
  html.dataset.accent = prefs.accentColor
  html.dataset.density = prefs.density
  html.dataset.motion = prefs.animation
}

export function AppearanceProvider({
  children,
  attribute = "class",
  defaultTheme = "system",
  enableSystem = true,
}: {
  children?: ReactNode
  attribute?: string
  defaultTheme?: Theme
  enableSystem?: boolean
}) {
  const [appearance, setAppearance] = useState<AppearancePreferences>(() => ({
    ...DEFAULT_APPEARANCE,
    colorMode: defaultTheme,
  }))
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">("light")
  const [mounted, setMounted] = useState(false)

  const resolvedTheme: "light" | "dark" =
    appearance.colorMode === "system" ? systemTheme : appearance.colorMode

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const initial = readStoredAppearance()
      setAppearance(initial)

      if (enableSystem) {
        try {
          setSystemTheme(
            window.matchMedia("(prefers-color-scheme: dark)").matches
              ? "dark"
              : "light"
          )
        } catch {
          setSystemTheme("light")
        }
      }

      setMounted(true)
    }, 0)

    return () => window.clearTimeout(timer)
  }, [enableSystem])

  useEffect(() => {
    if (!mounted) return

    applyAppearanceToDocument(appearance, resolvedTheme, attribute)
    persistAppearance(appearance)
  }, [appearance, resolvedTheme, attribute, mounted])

  useEffect(() => {
    if (!mounted || !enableSystem) return

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const handler = () => {
      setSystemTheme(mediaQuery.matches ? "dark" : "light")
    }
    mediaQuery.addEventListener("change", handler)
    return () => mediaQuery.removeEventListener("change", handler)
  }, [enableSystem, mounted])

  const setColorMode = useCallback((colorMode: ColorMode) => {
    setAppearance((prev) => ({ ...prev, colorMode }))
  }, [])

  const setUiStyle = useCallback((uiStyle: UiStyle) => {
    setAppearance((prev) => ({ ...prev, uiStyle }))
  }, [])

  const setAccentColor = useCallback((accentColor: AccentColor) => {
    setAppearance((prev) => ({ ...prev, accentColor }))
  }, [])

  const setDensity = useCallback((density: InterfaceDensity) => {
    setAppearance((prev) => ({ ...prev, density }))
  }, [])

  const setAnimation = useCallback((animation: AnimationMode) => {
    setAppearance((prev) => ({ ...prev, animation }))
  }, [])

  const resetAppearance = useCallback(() => {
    setAppearance({ ...DEFAULT_APPEARANCE })
  }, [])

  const appearanceValue = useMemo<AppearanceContextType>(
    () => ({
      appearance,
      resolvedTheme,
      mounted,
      setColorMode,
      setUiStyle,
      setAccentColor,
      setDensity,
      setAnimation,
      resetAppearance,
    }),
    [
      appearance,
      resolvedTheme,
      mounted,
      setColorMode,
      setUiStyle,
      setAccentColor,
      setDensity,
      setAnimation,
      resetAppearance,
    ]
  )

  const themeValue = useMemo<ThemeContextType>(
    () => ({
      theme: appearance.colorMode,
      setTheme: setColorMode,
      resolvedTheme,
      mounted,
    }),
    [appearance.colorMode, setColorMode, resolvedTheme, mounted]
  )

  return (
    <AppearanceContext.Provider value={appearanceValue}>
      <ThemeContext.Provider value={themeValue}>
        {children}
      </ThemeContext.Provider>
    </AppearanceContext.Provider>
  )
}

export function useAppearance() {
  const context = useContext(AppearanceContext)
  if (!context) {
    throw new Error("useAppearance must be used within an AppearanceProvider")
  }
  return context
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }
  return context
}

export const ThemeProvider = AppearanceProvider

export function AuthProvider({ children }: { children?: ReactNode }) {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured())
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminCheckLoading, setAdminCheckLoading] = useState(false)

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return
    }

    let active = true
    let authGeneration = 0
    let unsubscribe: (() => void) | undefined

    const initializeSession = async () => {
      try {
        const supabase = createClient()
        if (!active) return

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (_event, nextSession) => {
            if (!active) return
            authGeneration += 1
            setSession(nextSession)
            setUser(nextSession?.user ?? null)
            setAuthError(null)
            setLoading(false)
          }
        )
        unsubscribe = () => subscription.unsubscribe()

        const {
          data: { session: initialSession },
          error,
        } = await supabase.auth.getSession()
        if (!active) return

        // Only apply initial session if no auth events have fired yet
        if (authGeneration === 0) {
          if (error) {
            setAuthError("Status akun tidak dapat dimuat. Periksa koneksi lalu muat ulang halaman.")
          } else {
            setSession(initialSession)
            setUser(initialSession?.user ?? null)
          }
        }
        // If authGeneration > 0, events have already set the correct state
        setLoading(false)
      } catch {
        if (!active) return
        if (authGeneration === 0) {
          setAuthError("Status akun tidak dapat dimuat. Periksa koneksi lalu muat ulang halaman.")
        }
        setLoading(false)
      }
    }

    void Promise.resolve().then(initializeSession)

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  useEffect(() => {
    if (!user) {
      return
    }

    let cancelled = false
    const checkAdmin = async () => {
      if (!cancelled) setAdminCheckLoading(true)
      try {
        const response = await fetch("/api/auth/admin-check")
        if (!cancelled && response.ok) {
          const data = await response.json()
          setIsAdmin(data.isAdmin === true)
        } else if (!cancelled) {
          setIsAdmin(false)
        }
      } catch {
        if (!cancelled) setIsAdmin(false)
      } finally {
        if (!cancelled) setAdminCheckLoading(false)
      }
    }

    void checkAdmin()
    return () => {
      cancelled = true
    }
  }, [user])

  const effectiveIsAdmin = user ? isAdmin : false
  const effectiveAdminLoading = user ? adminCheckLoading : false

  const signOut = async () => {
    if (!isSupabaseConfigured()) {
      return { error: "Layanan akun belum siap. Coba lagi nanti." }
    }

    let signOutError: unknown = null
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signOut()
      signOutError = error
    } catch (error) {
      signOutError = error
    }

    if (signOutError) {
      const { getAuthErrorMessage } = await import("@/lib/auth-errors")
      return { error: getAuthErrorMessage(signOutError) }
    }

    setSession(null)
    setUser(null)
    setIsAdmin(false)
    setAdminCheckLoading(false)
    setLoading(false)
    router.replace("/login")
    router.refresh()
    return { error: null }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        authError,
        isAdmin: effectiveIsAdmin,
        adminCheckLoading: effectiveAdminLoading,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

export function AccountLogoutButton({ className }: { className: string }) {
  const { signOut } = useAuth()
  const [logoutError, setLogoutError] = useState("")
  const [loggingOut, setLoggingOut] = useState(false)

  const handleSignOut = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutError("")
    const result = await signOut()
    if (result.error) setLogoutError(result.error)
    setLoggingOut(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={loggingOut}
        className={`${className} disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className="mr-2">{loggingOut ? "Keluar..." : "Keluar"}</span>
      </button>
      {logoutError && (
        <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">
          {logoutError}
        </p>
      )}
    </>
  )
}

export { ThemeProvider as Providers }
