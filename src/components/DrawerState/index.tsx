"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import HeaderFull from "@/components/HeaderFull";
import ScrollToTop from "@/components/ScrollToTop";
import ErrorBoundary from "@/components/Common/ErrorBoundary";
import { ToastProvider } from "@/components/Common/Toast";
import { Providers, AuthProvider } from "@/app/providers";
import { SkinProvider } from "@/components/skins/SkinProvider";
import {
  OfflineIndicator,
  ServiceWorkerRegistrar,
} from "@/components/pwa/PWAControls";
import { FloatingNav } from "@/components/navigation/FloatingNav";
import { Live2DMascot } from "@/components/mascot/Live2DMascot";

const AUTH_ROUTES = ["/login", "/signup", "/verifikasi-email"];

export default function DrawerState({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  return (
    <SkinProvider>
      <Providers>
        <AuthProvider>
          <div className="isolate relative flex min-h-screen flex-col pt-16 pb-16 lg:pb-0">
            {!isAuthRoute && <HeaderFull />}
            <main className="flex-1 max-w-[90vw] mx-auto transition-[padding] duration-[var(--yh-duration)]">
              <ErrorBoundary>
                <ToastProvider>{children}</ToastProvider>
              </ErrorBoundary>
            </main>
            <ServiceWorkerRegistrar />
            {!isAuthRoute && <Live2DMascot />}
            {!isAuthRoute && <FloatingNav userRole={null} />}
            {!isAuthRoute && <ScrollToTop />}
            <OfflineIndicator />
          </div>
        </AuthProvider>
      </Providers>
    </SkinProvider>
  );
}
