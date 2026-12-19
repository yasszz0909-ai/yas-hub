"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState, type RefObject } from "react"
import { Bell, Layers, LogOut, Menu, ShieldCheck } from "lucide-react"
import ThemeToggler from "@/components/Header/ThemeToggler"
import { PWAInstallButton } from "@/components/pwa/PWAControls"
import { useAuth } from "@/app/providers"

interface HeaderFullProps {
  isDrawerOpen: boolean
  isDesktopSidebarOpen: boolean
  onToggleDrawer: () => void
  drawerTriggerRef: RefObject<HTMLButtonElement | null>
}

export default function HeaderFull({
  isDrawerOpen,
  isDesktopSidebarOpen,
  onToggleDrawer,
  drawerTriggerRef,
}: HeaderFullProps) {
  const pathname = usePathname()
  const {
    user,
    signOut,
    loading,
    authError,
    isAdmin,
    adminCheckLoading,
  } = useAuth()
  const [logoutError, setLogoutError] = useState("")
  const [loggingOut, setLoggingOut] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId) return
    let active = true
    const timer = window.setTimeout(() => {
      fetch("/api/notifications?unread=true", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((payload: { unreadCount?: number } | null) => {
          if (active && payload && typeof payload.unreadCount === "number") {
            setUnreadCount(payload.unreadCount)
          }
        })
        .catch(() => {
          // Silently ignore unread fetch error in header
        })
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [userId, pathname])

  const effectiveUnread = userId ? unreadCount : 0

  const handleSignOut = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutError("")
    const result = await signOut()
    if (result.error) setLogoutError(result.error)
    setLoggingOut(false)
  }

  return (
    <header
      inert={isDrawerOpen}
      className="fixed top-0 left-0 right-0 z-40 h-16 border-b border-[var(--yh-header-border)] bg-[var(--yh-header-bg)] backdrop-blur-[var(--yh-header-blur)] transition-colors duration-[var(--yh-duration)]"
    >
      <div className="flex h-full items-center justify-between px-3 sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            ref={drawerTriggerRef}
            type="button"
            onClick={onToggleDrawer}
            aria-label={
              isDesktopSidebarOpen
                ? "Ciutkan atau buka sidebar navigasi"
                : "Perluas sidebar navigasi"
            }
            aria-expanded={isDrawerOpen || isDesktopSidebarOpen}
            aria-controls="sidebar-drawer"
            className="flex cursor-pointer items-center justify-center rounded-[var(--yh-radius-control)] p-2 text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-[var(--yh-radius-control)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] shadow-sm transition-colors duration-[var(--yh-duration)]">
              <Layers className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <span className="text-base font-semibold tracking-tight text-[var(--yh-text-primary)]">
              Yas-Hub
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <PWAInstallButton compact />
          <ThemeToggler />
          {!loading ? (
            authError ? (
              <span
                className="max-w-48 text-xs text-red-600 dark:text-red-400"
                role="alert"
              >
                {authError}
              </span>
            ) : user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                {!adminCheckLoading && isAdmin && (
                  <Link
                    href="/admin"
                    className="hidden items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--yh-accent-text)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] hover:text-[var(--yh-btn-primary-fg)] sm:inline-flex"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                )}
                <Link
                  href="/notifikasi"
                  aria-label={
                    effectiveUnread > 0
                      ? `Notifikasi (${effectiveUnread} belum dibaca)`
                      : "Notifikasi"
                  }
                  className="relative flex h-9 w-9 items-center justify-center rounded-[var(--yh-radius-control)] text-[var(--yh-text-secondary)] transition-colors hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)]"
                >
                  <Bell className="h-4.5 w-4.5" aria-hidden="true" />
                  {effectiveUnread > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--yh-accent)] px-1 text-[10px] font-bold text-[var(--yh-accent-fg)]">
                      {effectiveUnread > 9 ? "9+" : effectiveUnread}
                    </span>
                  )}
                </Link>
                <Link
                  href="/akun"
                  aria-label="Profil akun"
                  className="flex items-center gap-2 rounded-[var(--yh-radius-control)] p-1 transition-colors hover:bg-[var(--yh-accent-soft)]"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
                    <span className="text-sm font-semibold">
                      {user.email?.charAt(0).toUpperCase() || "U"}
                    </span>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={loggingOut}
                  aria-label="Keluar dari akun"
                  title="Keluar"
                  className="hidden items-center gap-1.5 rounded-[var(--yh-radius-control)] px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/10 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:text-red-300 md:inline-flex"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 md:gap-3">
                <Link
                  href="/login"
                  className={`rounded-[var(--yh-radius-control)] px-3.5 py-2 text-xs font-medium transition-colors duration-[var(--yh-duration)] sm:text-sm ${
                    pathname === "/login"
                      ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                      : "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)]"
                  }`}
                >
                  Masuk
                </Link>
              </div>
            )
          ) : null}
        </div>
      </div>
      {logoutError && (
        <p
          className="absolute top-full right-4 mt-2 max-w-xs rounded-[var(--yh-radius-control)] border border-red-200 bg-[var(--yh-bg-card)] px-3 py-2 text-sm text-red-700 shadow-lg dark:border-red-900 dark:text-red-300"
          role="alert"
        >
          {logoutError}
        </p>
      )}
    </header>
  )
}
