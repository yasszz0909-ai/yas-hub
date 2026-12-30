"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import HeaderFull from "@/components/HeaderFull";
import ScrollToTop from "@/components/ScrollToTop";
import ErrorBoundary from "@/components/Common/ErrorBoundary";
import { ToastProvider } from "@/components/Common/Toast";
import { Providers, AuthProvider } from "@/app/providers";
import { MotionProvider } from "@/components/MotionProvider";
import {
  OfflineIndicator,
  ServiceWorkerRegistrar,
} from "@/components/pwa/PWAControls";
import AppNav from "@/components/navigation/AppNav";
import Breadcrumbs from "@/components/navigation/Breadcrumbs";
import { Live2DMascot } from "@/components/mascot/Live2DMascot";
import AppThemeProvider from "@/components/theme/AppThemeProvider";
import AppBackground from "@/components/theme/AppBackground";
import { TutorialProvider } from "@/components/tutorial/TutorialProvider";

const AUTH_ROUTES = ["/login", "/signup", "/verifikasi-email"];

export default function DrawerState({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  return (
      <Providers>
        <MotionProvider>
        <AuthProvider>
          <AppThemeProvider />
          <AppBackground />
          <TutorialProvider>
          <div className="isolate relative flex min-h-screen flex-col pt-16 pb-16 lg:pb-0">
            {!isAuthRoute && (
              <a
                href="#main-content"
                className="sr-only z-[70] rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-[var(--yh-btn-primary-fg)] focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
              >
                Lewati ke konten
              </a>
            )}
            {!isAuthRoute && <HeaderFull />}
            <main
              id="main-content"
              tabIndex={-1}
              className={`flex-1 w-full transition-[padding] duration-[var(--yh-duration)] motion-reduce:transition-none focus:outline-none ${
                isAuthRoute ? "" : "lg:pl-[var(--yh-sidebar-width)]"
              }`}
            >
              {!isAuthRoute && <Breadcrumbs />}
              <ErrorBoundary>
                <ToastProvider>{children}</ToastProvider>
              </ErrorBoundary>
            </main>
            <ServiceWorkerRegistrar />
            {!isAuthRoute && <Live2DMascot />}
            {!isAuthRoute && <AppNav />}
            {!isAuthRoute && <ScrollToTop />}
            <OfflineIndicator />
          </div>
          </TutorialProvider>
        </AuthProvider>
        </MotionProvider>
      </Providers>
  );
}
