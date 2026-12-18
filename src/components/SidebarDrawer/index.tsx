"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  useEffect,
  useCallback,
  useRef,
  useState,
  type RefObject,
} from "react"
import { useAuth } from "@/app/providers"

const FOCUSABLE_ELEMENT_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "[tabindex]:not([tabindex=\"-1\"])",
].join(",")

const drawerItems = [
  { title: "Dashboard", href: "/" },
  { title: "Jelajahi Mini-App", href: "/apps" },
  { title: "Pengaturan", href: "/pengaturan" },
  { title: "Akun", href: "/akun" },
]

function NavList({
  pathname,
  onNavigate,
  isAdmin = false,
}: {
  pathname: string
  onNavigate?: () => void
  isAdmin?: boolean
}) {
  const adminItems = isAdmin ? [{ title: "Admin Center", href: "/admin" }] : []
  const allItems = [...drawerItems, ...adminItems]
  return (
    <nav className="space-y-1 p-4" aria-label="Navigasi utama">
      {drawerItems.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.title}
            href={item.href}
            onClick={onNavigate}
            className={`flex w-full items-center rounded-[var(--yh-radius-control)] px-4 py-2.5 text-sm font-medium transition-colors duration-[var(--yh-duration)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] ${
              isActive
                ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] shadow-sm"
                : "text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)]"
            }`}
            aria-current={isActive ? "page" : undefined}
          >
            {item.title}
          </Link>
        )
      })}
    </nav>
  )
}

export default function SidebarDrawer({
  isOpen,
  isDesktopOpen,
  onClose,
  onCloseDesktop,
  triggerRef,
}: {
  isOpen: boolean
  isDesktopOpen: boolean
  onClose: () => void
  onCloseDesktop: () => void
  triggerRef: RefObject<HTMLButtonElement | null>
}) {
  const pathname = usePathname()
  const prevPathname = useRef<string | null>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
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

  const handleClose = useCallback(() => {
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!isOpen) return
    wasOpen.current = true
    const initialFocusTarget = closeButtonRef.current ?? drawerRef.current
    initialFocusTarget?.focus()
  }, [isOpen])

  useEffect(() => {
    if (isOpen || !wasOpen.current) return
    wasOpen.current = false
    triggerRef.current?.focus()
  }, [isOpen, triggerRef])

  useEffect(() => {
    if (!isOpen) return

    const drawer = drawerRef.current
    if (!drawer) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        handleClose()
        return
      }

      if (e.key !== "Tab") return

      const focusableElements = Array.from(
        drawer.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENT_SELECTOR)
      ).filter((element) => element.getClientRects().length > 0)

      if (focusableElements.length === 0) {
        e.preventDefault()
        drawer.focus()
        return
      }

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]
      const focusIsOutsideDrawer = !drawer.contains(document.activeElement)

      if (e.shiftKey && (document.activeElement === firstElement || focusIsOutsideDrawer)) {
        e.preventDefault()
        lastElement.focus()
      } else if (
        !e.shiftKey &&
        (document.activeElement === lastElement || focusIsOutsideDrawer)
      ) {
        e.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, handleClose])

  useEffect(() => {
    if (prevPathname.current === null) {
      prevPathname.current = pathname
      return
    }

    if (prevPathname.current !== pathname && isOpen) {
      handleClose()
    }

    prevPathname.current = pathname
  }, [pathname, isOpen, handleClose])

  const accountFooter = (isMobileDrawer: boolean) => (
    <div className="mt-auto border-t border-[var(--yh-border-surface)] p-4">
      {loading ? null : authError ? (
        <p className="text-xs text-red-600 dark:text-red-300" role="alert">
          {authError}
        </p>
      ) : user ? (
        <>
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
              <span className="text-xs font-semibold">
                {user.email?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--yh-text-primary)]">
                {user.user_metadata?.full_name || user.email?.split("@")[0] || "Pengguna"}
              </p>
              <p className="truncate text-xs text-[var(--yh-text-secondary)]">
                {user.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (loggingOut) return
              setLoggingOut(true)
              setLogoutError("")
              const result = await signOut()
              setLoggingOut(false)
              if (result.error) {
                setLogoutError(result.error)
                return
              }
              if (isMobileDrawer) handleClose()
            }}
            disabled={loggingOut}
            className="w-full rounded-[var(--yh-radius-control)] px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-300 dark:hover:text-red-200"
          >
            {loggingOut ? "Keluar..." : "Keluar"}
          </button>
        </>
      ) : (
        <div className="space-y-2">
          <Link
            href="/login"
            onClick={isMobileDrawer ? handleClose : undefined}
            className="block w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-4 py-2 text-center text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            Masuk
          </Link>
        </div>
      )}
      {logoutError && (
        <p className="mt-2 text-xs text-red-600 dark:text-red-300" role="alert">
          {logoutError}
        </p>
      )}
      <p className="mt-4 text-xs text-[var(--yh-text-muted)]">
        Yas-Hub — Satu Hub, Banyak Dunia
      </p>
    </div>
  )

  return (
    <>
      {/* Persistent Collapsible Desktop Sidebar */}
      <aside
        aria-label="Sidebar desktop"
        inert={!isDesktopOpen}
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:top-16 lg:z-30 lg:flex lg:w-60 xl:w-64 lg:flex-col lg:border-r lg:border-[var(--yh-border-surface)] lg:bg-[var(--yh-bg-surface)] lg:backdrop-blur-[var(--yh-blur)] lg:transition-transform lg:duration-[var(--yh-duration)] ${
          isDesktopOpen ? "lg:translate-x-0" : "lg:-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--yh-border-surface)] px-4 py-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
            Menu
          </span>
          <button
            type="button"
            onClick={onCloseDesktop}
            aria-label="Tutup sidebar"
            title="Tutup sidebar"
            className="cursor-pointer rounded-[var(--yh-radius-control)] p-1.5 text-[var(--yh-text-secondary)] transition-colors hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="stroke-current"
            >
              <path
                d="M15 18l-6-6 6-6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavList pathname={pathname} isAdmin={isAdmin} />
        </div>
        {accountFooter(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={handleClose}
          aria-hidden="true"
        />
      )}
      <aside
        ref={drawerRef}
        id="sidebar-drawer"
        inert={!isOpen}
        tabIndex={-1}
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] transition-transform duration-[var(--yh-duration)] ease-in-out lg:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Sidebar navigasi"
      >
        <div className="flex items-center justify-between border-b border-[var(--yh-border-surface)] px-6 py-4">
          <span className="text-base font-bold tracking-tight text-[var(--yh-text-primary)]">
            Yas-Hub
          </span>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Tutup sidebar"
            className="rounded-[var(--yh-radius-control)] p-2 text-[var(--yh-text-secondary)] transition-colors hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="h-5 w-5 stroke-current"
            >
              <path
                d="M18 6L6 18M6 6l12 12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <NavList pathname={pathname} onNavigate={handleClose} isAdmin={isAdmin} />
        </div>

        {accountFooter(true)}
      </aside>
    </>
  )
}
