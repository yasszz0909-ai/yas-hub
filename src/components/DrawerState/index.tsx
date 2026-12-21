"use client"

import { useCallback, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Bell,
  Grid2x2,
  Home,
  User,
} from "lucide-react"
import HeaderFull from "@/components/HeaderFull"
import SidebarDrawer from "@/components/SidebarDrawer"
import ScrollToTop from "@/components/ScrollToTop"
import ErrorBoundary from "@/components/Common/ErrorBoundary"
import { ToastProvider } from "@/components/Common/Toast"
import { Providers, AuthProvider } from "@/app/providers"
import { SkinProvider } from "@/components/skins/SkinProvider"
import {
  OfflineIndicator,
  ServiceWorkerRegistrar,
} from "@/components/pwa/PWAControls"
import { FloatingNav } from "@/components/navigation/FloatingNav"
import Mascot from "@/components/mascot/Mascot"

const AUTH_ROUTES = ["/login", "/signup", "/verifikasi-email"]

const MOBILE_TABS = [
  { href: "/", label: "Beranda", icon: Home, exact: true },
  { href: "/apps", label: "Apps", icon: Grid2x2, exact: false },
  { href: "/notifikasi", label: "Notif", icon: Bell, exact: false },
  { href: "/akun", label: "Akun", icon: User, exact: false },
] as const

function MobileBottomNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Navigasi bawah seluler"
      className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-[var(--yh-header-border)] bg-[var(--yh-header-bg)] px-2 backdrop-blur-[var(--yh-header-blur)] lg:hidden"
    >
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon
        const isActive = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`)

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[var(--yh-radius-control)] py-1.5 text-[11px] font-medium transition-colors ${
              isActive
                ? "text-[var(--yh-accent-text)]"
                : "text-[var(--yh-text-muted)] hover:text-[var(--yh-text-primary)]"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

export default function DrawerState({
  children,
}: {
  children: React.ReactNode
}) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true)
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null)
  const pathname = usePathname()
  const isAuthRoute = AUTH_ROUTES.includes(pathname)

  const handleToggleSidebar = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 992) {
      setIsDesktopSidebarOpen((prev) => !prev)
    } else {
      setIsDrawerOpen((prev) => !prev)
    }
  }, [])

  const handleCloseDrawer = useCallback(() => {
    setIsDrawerOpen(false)
  }, [])

  const handleToggleDesktopSidebar = useCallback(() => {
    setIsDesktopSidebarOpen((prev) => !prev)
  }, [])

  return (
    <SkinProvider>
      <Providers>
        <AuthProvider>
        <div className="isolate relative flex min-h-screen flex-col pt-16 pb-16 lg:pb-0">
          {!isAuthRoute && (
            <>
              <HeaderFull
                isDrawerOpen={isDrawerOpen}
                isDesktopSidebarOpen={isDesktopSidebarOpen}
                onToggleDrawer={handleToggleSidebar}
                drawerTriggerRef={drawerTriggerRef}
              />
              <SidebarDrawer
                isOpen={isDrawerOpen}
                isDesktopOpen={isDesktopSidebarOpen}
                onClose={handleCloseDrawer}
                onCloseDesktop={handleToggleDesktopSidebar}
                triggerRef={drawerTriggerRef}
              />
            </>
          )}
          <main
            className={`flex-1 transition-[padding] duration-[var(--yh-duration)] max-w-[90vw] mx-auto ${
              isAuthRoute
                ? ""
                : isDesktopSidebarOpen
                  ? "lg:pl-4 xl:pl-6"
                  : "lg:pl-4"
            }`}
            inert={isDrawerOpen}
          >
            <ErrorBoundary>
              <ToastProvider>{children}</ToastProvider>
            </ErrorBoundary>
          </main>
          <ServiceWorkerRegistrar />
          {!isAuthRoute && <MobileBottomNav />}
          {!isAuthRoute && <ScrollToTop />}
          <OfflineIndicator />
          {isDrawerOpen && !isAuthRoute && (
            <div
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
              onClick={() => setIsDrawerOpen(false)}
              aria-hidden="true"
            />
          )}
        </div>
        {!isAuthRoute && <FloatingNav userRole={null} />}
        {!isAuthRoute && <Mascot />}
      </AuthProvider>
    </Providers>
  </SkinProvider>
  )
}
