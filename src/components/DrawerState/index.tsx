"use client"

import { useCallback, useRef, useState } from "react"
import HeaderFull from "@/components/HeaderFull"
import SidebarDrawer from "@/components/SidebarDrawer"
import ScrollToTop from "@/components/ScrollToTop"
import { Providers, AuthProvider } from "@/app/providers"
import { usePathname } from "next/navigation"

const AUTH_ROUTES = ["/login", "/signup", "/verifikasi-email"]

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

  const handleCloseDesktopSidebar = useCallback(() => {
    setIsDesktopSidebarOpen(false)
  }, [])

  return (
    <Providers>
      <AuthProvider>
        <div className="isolate relative flex min-h-screen flex-col pt-16">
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
                onCloseDesktop={handleCloseDesktopSidebar}
                triggerRef={drawerTriggerRef}
              />
            </>
          )}
          <main
            className={`flex-1 transition-[padding] duration-[var(--yh-duration)] ${
              !isAuthRoute && isDesktopSidebarOpen ? "lg:pl-60 xl:pl-64" : ""
            }`}
            inert={isDrawerOpen}
          >
            {children}
          </main>
          {!isAuthRoute && <ScrollToTop />}
          {isDrawerOpen && !isAuthRoute && (
            <div
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
              onClick={() => setIsDrawerOpen(false)}
              aria-hidden="true"
            />
          )}
        </div>
      </AuthProvider>
    </Providers>
  )
}
