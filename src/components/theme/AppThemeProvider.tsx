"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { themeIdForPathname } from "@/lib/theme/themes";

/**
 * Menulis `data-app-theme` di <html> sesuai rute yang sedang dibuka.
 * Tidak ada pilihan user: tema selalu mengikuti mini app.
 */
export default function AppThemeProvider() {
  const pathname = usePathname();

  useEffect(() => {
    document.documentElement.dataset.appTheme = themeIdForPathname(pathname);
  }, [pathname]);

  return null;
}
