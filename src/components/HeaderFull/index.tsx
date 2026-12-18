"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type RefObject, useEffect } from "react"
import ThemeToggler from "@/components/Header/ThemeToggler"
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
  const { user, signOut, loading, authError } = useAuth()
  const [logoutError, setLogoutError] = useState("")
  const [loggingOut, setLoggingOut] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminCheckLoading, setAdminCheckLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setTimeout(() => {
        setIsAdmin(false)
        setAdminCheckLoading(false)
      }, 0)
      return
    }

    const checkAdmin = async () => {
      try {
        const response = await fetch("/api/auth/admin-check")
        if (response.ok) {
          const data = await response.json()
          setIsAdmin(data.isAdmin === true)
        } else {
          setIsAdmin(false)
        }
      } catch {
        setIsAdmin(false)
      } finally {
        setAdminCheckLoading(false)
      }
    }

    checkAdmin()
  }, [user])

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
      <div className="flex h-full items-center justify-between px-3 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            ref={drawerTriggerRef}
            type="button"
            onClick={onToggleDrawer}
            aria-label={isDesktopSidebarOpen ? "Tutup atau buka sidebar navigasi" : "Buka sidebar navigasi"}
            aria-expanded={isDrawerOpen || isDesktopSidebarOpen}
            aria-controls="sidebar-drawer"
            className="flex cursor-pointer items-center justify-center rounded-[var(--yh-radius-control)] p-2 text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="h-6 w-6 stroke-current"
            >
              <path
                d="M4 6h16M4 12h16M4 18h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-[var(--yh-radius-control)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] shadow-sm transition-colors duration-[var(--yh-duration)]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="h-5 w-5"
              >
                <path
                  d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-base font-semibold tracking-tight text-[var(--yh-text-primary)]">
              Yas-Hub
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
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
              <div className="flex items-center gap-2 md:gap-4">
                {!adminCheckLoading && isAdmin && (
                  <Link
                    href="/admin"
                    className="rounded-[var(--yh-radius-control)] px-3 py-2 text-xs font-medium text-[var(--yh-accent-text)] bg-[var(--yh-accent-soft)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
                  >
                    Admin Center
                  </Link>
                )}
                <Link
                  href="/akun"
                  className="flex items-center gap-2 rounded-[var(--yh-radius-control)] p-1 transition-colors hover:bg-[var(--yh-accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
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
                  className="hidden rounded-[var(--yh-radius-control)] px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:text-red-300 md:inline-flex"
                >
                  {loggingOut ? "Keluar..." : "Keluar"}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 md:gap-3">
                <Link
                  href="/login"
                  className={`rounded-[var(--yh-radius-control)] px-3 py-2 text-xs font-medium transition-colors duration-[var(--yh-duration)] sm:text-sm ${
                    pathname === "/login"
                      ? "text-[var(--yh-accent-text)] bg-[var(--yh-accent-soft)]"
                      : "text-[var(--yh-text-secondary)] hover:text-[var(--yh-accent-text)]"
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
