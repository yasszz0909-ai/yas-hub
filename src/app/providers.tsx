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
  type BackgroundStyle,
  type BorderRadiusMode,
  type ColorMode,
  type InterfaceDensity,
  type UiStyle,
} from "@/lib/appearance/config"

type Theme = ColorMode

export type CloudSyncState = "idle" | "syncing" | "saved" | "local_only" | "conflict" | "error"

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
  syncState: CloudSyncState
  syncMessage: string | null
  appearanceVersion: number | null
  setColorMode: (colorMode: ColorMode) => void
  setUiStyle: (uiStyle: UiStyle) => void
  setAccentColor: (accentColor: AccentColor) => void
  setDensity: (density: InterfaceDensity) => void
  setAnimation: (animation: AnimationMode) => void
  setBorderRadius: (borderRadius: BorderRadiusMode) => void
  setBackgroundStyle: (backgroundStyle: BackgroundStyle) => void
  saveAppearanceToCloud: (options?: { force?: boolean }) => Promise<void>
  loadAppearanceFromCloud: () => Promise<void>
  resetAppearance: () => void
}

const AppearanceContext = createContext<AppearanceContextType>({
  appearance: DEFAULT_APPEARANCE,
  resolvedTheme: "light",
  mounted: false,
  syncState: "idle",
  syncMessage: null,
  appearanceVersion: null,
  setColorMode: () => {},
  setUiStyle: () => {},
  setAccentColor: () => {},
  setDensity: () => {},
  setAnimation: () => {},
  setBorderRadius: () => {},
  setBackgroundStyle: () => {},
  saveAppearanceToCloud: async () => {},
  loadAppearanceFromCloud: async () => {},
  resetAppearance: () => {},
})

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  authError: string | null
  isAdmin: boolean
  adminCheckLoading: boolean
  isDeveloper: boolean
  developerStatus: "none" | "pending" | "approved" | "suspended" | "rejected"
  developerCheckLoading: boolean
  refreshRoleStatus: () => Promise<void>
  signOut: () => Promise<{ error: string | null }>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  authError: null,
  isAdmin: false,
  adminCheckLoading: false,
  isDeveloper: false,
  developerStatus: "none",
  developerCheckLoading: false,
  refreshRoleStatus: async () => {},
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
  const skinActive = html.hasAttribute("data-skin")

  if (!skinActive) {
    if (attribute === "class") {
      html.classList.remove("light", "dark")
      html.classList.add(resolved)
    } else if (resolved === "dark") {
      html.setAttribute(attribute, "dark")
    } else {
      html.removeAttribute(attribute)
    }
  }

  html.dataset.uiStyle = prefs.uiStyle
  html.dataset.accent = prefs.accentColor
  html.dataset.density = prefs.density
  html.dataset.motion = prefs.animation
  html.dataset.radius = prefs.borderRadius
  html.dataset.bg = prefs.backgroundStyle
}

function exitPresetSkinToCustom(): void {
  if (typeof document === "undefined") return
  const html = document.documentElement
  if (html.hasAttribute("data-skin")) {
    html.removeAttribute("data-skin")
    try {
      window.localStorage.setItem("yh-skin", "custom")
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(new CustomEvent("yh-skin-change", { detail: null }))
  }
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
  const [syncState, setSyncState] = useState<CloudSyncState>("idle")
  const [syncMessage, setSyncMessage] = useState<string | null>(null)
  const [appearanceVersion, setAppearanceVersion] = useState<number | null>(null)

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

  const loadAppearanceFromCloud = useCallback(async () => {
    try {
      const response = await fetch("/api/preferences", { cache: "no-store" })
      if (response.status === 401) {
        setSyncState("local_only")
        setSyncMessage("Masuk dengan Google untuk menyinkronkan tampilan ke cloud.")
        return
      }
      if (!response.ok) {
        setSyncState("local_only")
        setSyncMessage("Tampilan disimpan lokal.")
        return
      }
      const payload = (await response.json()) as {
        schemaReady?: boolean
        data?: { appearance?: unknown; version?: number } | null
      }
      if (payload.schemaReady === false) {
        setSyncState("local_only")
        setSyncMessage("Tabel user_preferences belum dijalankan — tersimpan lokal.")
        return
      }
      if (payload.data?.appearance) {
        const sanitized = sanitizeAppearance(payload.data.appearance)
        setAppearance(sanitized)
        setAppearanceVersion(
          typeof payload.data.version === "number" ? payload.data.version : 1
        )
        setSyncState("saved")
        setSyncMessage("Preferensi dimuat dari cloud.")
      }
    } catch {
      setSyncState("local_only")
      setSyncMessage("Mode offline — menggunakan preferensi lokal.")
    }
  }, [])

  const saveAppearanceToCloud = useCallback(
    async (options?: { force?: boolean }) => {
      setSyncState("syncing")
      setSyncMessage(null)
      try {
        const response = await fetch("/api/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...appearance,
            baseVersion: options?.force ? undefined : appearanceVersion ?? undefined,
          }),
        })
        const payload = (await response.json().catch(() => ({}))) as {
          schemaReady?: boolean
          version?: number
          error?: string
          data?: { version?: number }
        }

        if (response.status === 401) {
          setSyncState("local_only")
          setSyncMessage("Tersimpan lokal. Masuk dengan Google untuk sinkronisasi cloud.")
          return
        }
        if (response.status === 409) {
          setSyncState("conflict")
          setSyncMessage(
            payload.error ||
              "Terdapat perubahan lebih baru di perangkat lain. Muat ulang dari cloud atau timpa."
          )
          return
        }
        if (payload.schemaReady === false) {
          setSyncState("local_only")
          setSyncMessage("Tersimpan lokal. Migrasi user_preferences belum tersedia.")
          return
        }
        if (!response.ok) {
          setSyncState("error")
          setSyncMessage(payload.error || "Gagal menyimpan ke cloud. Tersimpan lokal.")
          return
        }

        const nextVer = payload.data?.version ?? payload.version ?? 1
        setAppearanceVersion(nextVer)
        setSyncState("saved")
        setSyncMessage("Tersimpan dan disinkronkan ke cloud.")
      } catch {
        setSyncState("error")
        setSyncMessage("Koneksi bermasalah. Perubahan tetap tersimpan di perangkat ini.")
      }
    },
    [appearance, appearanceVersion]
  )

  const setColorMode = useCallback((colorMode: ColorMode) => {
    exitPresetSkinToCustom()
    setAppearance((prev) => ({ ...prev, colorMode }))
    setSyncState((prev) => (prev === "saved" ? "idle" : prev))
  }, [])

  const setUiStyle = useCallback((uiStyle: UiStyle) => {
    exitPresetSkinToCustom()
    setAppearance((prev) => ({ ...prev, uiStyle }))
    setSyncState((prev) => (prev === "saved" ? "idle" : prev))
  }, [])

  const setAccentColor = useCallback((accentColor: AccentColor) => {
    exitPresetSkinToCustom()
    setAppearance((prev) => ({ ...prev, accentColor }))
    setSyncState((prev) => (prev === "saved" ? "idle" : prev))
  }, [])

  const setDensity = useCallback((density: InterfaceDensity) => {
    exitPresetSkinToCustom()
    setAppearance((prev) => ({ ...prev, density }))
    setSyncState((prev) => (prev === "saved" ? "idle" : prev))
  }, [])

  const setAnimation = useCallback((animation: AnimationMode) => {
    exitPresetSkinToCustom()
    setAppearance((prev) => ({ ...prev, animation }))
    setSyncState((prev) => (prev === "saved" ? "idle" : prev))
  }, [])

  const setBorderRadius = useCallback((borderRadius: BorderRadiusMode) => {
    exitPresetSkinToCustom()
    setAppearance((prev) => ({ ...prev, borderRadius }))
    setSyncState((prev) => (prev === "saved" ? "idle" : prev))
  }, [])

  const setBackgroundStyle = useCallback((backgroundStyle: BackgroundStyle) => {
    exitPresetSkinToCustom()
    setAppearance((prev) => ({ ...prev, backgroundStyle }))
    setSyncState((prev) => (prev === "saved" ? "idle" : prev))
  }, [])

  const resetAppearance = useCallback(() => {
    exitPresetSkinToCustom()
    setAppearance({ ...DEFAULT_APPEARANCE })
    setSyncState("idle")
    setSyncMessage("Tampilan dikembalikan ke pengaturan awal.")
  }, [])

  const appearanceValue = useMemo<AppearanceContextType>(
    () => ({
      appearance,
      resolvedTheme,
      mounted,
      syncState,
      syncMessage,
      appearanceVersion,
      setColorMode,
      setUiStyle,
      setAccentColor,
      setDensity,
      setAnimation,
      setBorderRadius,
      setBackgroundStyle,
      saveAppearanceToCloud,
      loadAppearanceFromCloud,
      resetAppearance,
    }),
    [
      appearance,
      resolvedTheme,
      mounted,
      syncState,
      syncMessage,
      appearanceVersion,
      setColorMode,
      setUiStyle,
      setAccentColor,
      setDensity,
      setAnimation,
      setBorderRadius,
      setBackgroundStyle,
      saveAppearanceToCloud,
      loadAppearanceFromCloud,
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
  const [isDeveloper, setIsDeveloper] = useState(false)
  const [developerStatus, setDeveloperStatus] = useState<
    "none" | "pending" | "approved" | "suspended" | "rejected"
  >("none")
  const [developerCheckLoading, setDeveloperCheckLoading] = useState(false)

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

        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (!active) return
          authGeneration += 1
          setSession(nextSession)
          setUser(nextSession?.user ?? null)
          setAuthError(null)
          setLoading(false)
        })
        unsubscribe = () => subscription.unsubscribe()

        const {
          data: { session: initialSession },
          error,
        } = await supabase.auth.getSession()
        if (!active) return

        if (authGeneration === 0) {
          if (error) {
            setAuthError(
              "Status akun tidak dapat dimuat. Periksa koneksi lalu muat ulang halaman."
            )
          } else {
            setSession(initialSession)
            setUser(initialSession?.user ?? null)
          }
        }
        setLoading(false)
      } catch {
        if (!active) return
        if (authGeneration === 0) {
          setAuthError(
            "Status akun tidak dapat dimuat. Periksa koneksi lalu muat ulang halaman."
          )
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

  const userId = user?.id ?? null

  const refreshRoleStatus = useCallback(async () => {
    if (!userId) return
    setAdminCheckLoading(true)
    setDeveloperCheckLoading(true)
    try {
      const [adminRes, devRes] = await Promise.allSettled([
        fetch("/api/auth/admin-check", { cache: "no-store" }),
        fetch("/api/auth/developer-check", { cache: "no-store" }),
      ])

      if (adminRes.status === "fulfilled" && adminRes.value.ok) {
        const data = (await adminRes.value.json()) as { isAdmin?: boolean }
        setIsAdmin(data.isAdmin === true)
      } else {
        setIsAdmin(false)
      }

      if (devRes.status === "fulfilled" && devRes.value.ok) {
        const data = (await devRes.value.json()) as {
          isDeveloper?: boolean
          verificationStatus?: "none" | "pending" | "approved" | "suspended" | "rejected"
        }
        setIsDeveloper(data.isDeveloper === true)
        setDeveloperStatus(data.verificationStatus ?? "none")
      } else {
        setIsDeveloper(false)
        setDeveloperStatus("none")
      }
    } catch {
      setIsAdmin(false)
      setIsDeveloper(false)
      setDeveloperStatus("none")
    } finally {
      setAdminCheckLoading(false)
      setDeveloperCheckLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (!userId) return
    const timer = window.setTimeout(() => {
      void refreshRoleStatus()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [userId, refreshRoleStatus])

  const effectiveIsAdmin = userId ? isAdmin : false
  const effectiveAdminLoading = userId ? adminCheckLoading : false
  const effectiveIsDeveloper = userId ? isDeveloper : false
  const effectiveDevStatus = userId ? developerStatus : "none"
  const effectiveDevLoading = userId ? developerCheckLoading : false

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
    setIsDeveloper(false)
    setDeveloperStatus("none")
    setDeveloperCheckLoading(false)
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
        isDeveloper: effectiveIsDeveloper,
        developerStatus: effectiveDevStatus,
        developerCheckLoading: effectiveDevLoading,
        refreshRoleStatus,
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
