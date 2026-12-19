"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  useEffect,
  useCallback,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from "react"
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Heart,
  Home,
  LogOut,
  MessageSquare,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react"
import { useAuth } from "@/app/providers"
import { PWAInstallButton } from "@/components/pwa/PWAControls"

const FOCUSABLE_ELEMENT_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex]:not([tabindex="-1"])',
].join(",")

interface NavItem {
  title: string
  href: string
  icon: ComponentType<{ className?: string }>
  group: "main" | "social" | "role"
}

const PRIMARY_ITEMS: readonly NavItem[] = [
  { title: "Dashboard", href: "/", icon: Home, group: "main" },
  { title: "Jelajahi MiniApp", href: "/apps", icon: Grid2x2, group: "main" },
  { title: "Favorit", href: "/favorit", icon: Heart, group: "main" },
  { title: "Pengaturan", href: "/pengaturan", icon: Settings, group: "main" },
  { title: "Akun", href: "/akun", icon: User, group: "main" },
]

const SOCIAL_ITEMS: readonly NavItem[] = [
  { title: "Stories", href: "/stories", icon: Sparkles, group: "social" },
  { title: "Chat Pribadi", href: "/chat", icon: MessageSquare, group: "social" },
  { title: "Notifikasi", href: "/notifikasi", icon: Bell, group: "social" },
]

function NavList({
  pathname,
  collapsed = false,
  onNavigate,
  isAdmin = false,
}: {
  pathname: string
  collapsed?: boolean
  onNavigate?: () => void
  isAdmin?: boolean
}) {
  const roleItems: NavItem[] = []
  if (isAdmin) {
    roleItems.push({
      title: "Admin Center",
      href: "/admin",
      icon: ShieldCheck,
      group: "role",
    })
  }

  const sections = [
    { label: "Utama", items: PRIMARY_ITEMS },
    { label: "Komunitas & Info", items: SOCIAL_ITEMS },
    ...(roleItems.length > 0 ? [{ label: "Pengelola", items: roleItems }] : []),
  ]

  return (
    <nav className="space-y-5 p-3" aria-label="Navigasi utama">
      {sections.map((section) => (
        <div key={section.label}>
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
              {section.label}
            </p>
          )}
          <div className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.title : undefined}
                  aria-label={collapsed ? item.title : undefined}
                  className={`group flex w-full items-center gap-3 rounded-[var(--yh-radius-control)] text-sm font-medium transition-colors duration-[var(--yh-duration)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] ${
                    collapsed ? "justify-center p-2.5" : "px-3 py-2"
                  } ${
                    isActive
                      ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] shadow-sm"
                      : "text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)]"
                  }`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.title}</span>}
                </Link>
              )
            })}
          </div>
        </div>
      ))}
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
  const { user, signOut, loading, authError, isAdmin, adminCheckLoading } = useAuth()
  const [logoutError, setLogoutError] = useState("")
  const [loggingOut, setLoggingOut] = useState(false)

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

  const accountFooter = (isMobileDrawer: boolean, collapsed = false) => (
    <div className="mt-auto border-t border-[var(--yh-border-surface)] p-3">
      {loading ? null : authError ? (
        !collapsed && (
          <p className="text-xs text-red-600 dark:text-red-300" role="alert">
            {authError}
          </p>
        )
      ) : user ? (
        <>
          <Link
            href="/akun"
            title={collapsed ? user.email ?? "Akun" : undefined}
            className={`mb-2 flex items-center gap-2.5 rounded-[var(--yh-radius-control)] p-1.5 transition-colors hover:bg-[var(--yh-accent-soft)] ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
              <span className="text-xs font-semibold">
                {user.email?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--yh-text-primary)]">
                  {user.user_metadata?.full_name || user.email?.split("@")[0] || "Pengguna"}
                </p>
                <p className="truncate text-xs text-[var(--yh-text-secondary)]">
                  {user.email}
                </p>
              </div>
            )}
          </Link>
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
            title={collapsed ? "Keluar" : undefined}
            aria-label={collapsed ? "Keluar" : undefined}
            className={`flex w-full items-center gap-2 rounded-[var(--yh-radius-control)] px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-300 dark:hover:text-red-200 ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>{loggingOut ? "Keluar..." : "Keluar"}</span>}
          </button>
        </>
      ) : (
        <Link
          href="/login"
          onClick={isMobileDrawer ? handleClose : undefined}
          title={collapsed ? "Masuk" : undefined}
          className="block w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-3 py-2 text-center text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          {collapsed ? <User className="mx-auto h-4 w-4" aria-hidden="true" /> : "Masuk"}
        </Link>
      )}
      {logoutError && !collapsed && (
        <p className="mt-2 text-xs text-red-600 dark:text-red-300" role="alert">
          {logoutError}
        </p>
      )}
      {!collapsed && (
        <div className="mt-2.5 space-y-2.5">
          <PWAInstallButton fullWidth />
          <p className="px-1 text-[11px] text-[var(--yh-text-muted)]">
            Yas-Hub — Satu Hub, Banyak Dunia
          </p>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Persistent Collapsible Desktop Sidebar / Icon Rail */}
      <aside
        aria-label="Sidebar desktop"
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:top-16 lg:z-30 lg:flex lg:flex-col lg:border-r lg:border-[var(--yh-border-surface)] lg:bg-[var(--yh-bg-surface)] lg:backdrop-blur-[var(--yh-blur)] lg:transition-[width] lg:duration-[var(--yh-duration)] ${
          isDesktopOpen ? "lg:w-60 xl:w-64" : "lg:w-[72px]"
        }`}
      >
        <div
          className={`flex items-center border-b border-[var(--yh-border-surface)] px-3 py-2.5 ${
            isDesktopOpen ? "justify-between" : "justify-center"
          }`}
        >
          {isDesktopOpen && (
            <span className="px-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
              Navigasi
            </span>
          )}
          <button
            type="button"
            onClick={onCloseDesktop}
            aria-label={isDesktopOpen ? "Ciutkan sidebar" : "Perluas sidebar"}
            title={isDesktopOpen ? "Ciutkan sidebar" : "Perluas sidebar"}
            className="cursor-pointer rounded-[var(--yh-radius-control)] p-1.5 text-[var(--yh-text-secondary)] transition-colors hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            {isDesktopOpen ? (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavList
            pathname={pathname}
            collapsed={!isDesktopOpen}
            isAdmin={!adminCheckLoading && isAdmin}
          />
        </div>
        {accountFooter(false, !isDesktopOpen)}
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
        <div className="flex items-center justify-between border-b border-[var(--yh-border-surface)] px-5 py-4">
          <span className="text-base font-bold tracking-tight text-[var(--yh-text-primary)]">
            Yas-Hub
          </span>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Tutup sidebar"
            className="rounded-[var(--yh-radius-control)] p-2 text-[var(--yh-text-secondary)] transition-colors hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <NavList
            pathname={pathname}
            onNavigate={handleClose}
            isAdmin={!adminCheckLoading && isAdmin}
          />
        </div>

        {accountFooter(true, false)}
      </aside>
    </>
  )
}
