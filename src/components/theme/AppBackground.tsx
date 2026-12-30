"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { APP_THEMES, themeIdForPathname } from "@/lib/theme/themes";

/**
 * Lapisan background dekoratif di belakang konten.
 * - Gradien warna gabungan palet tema (tanpa berkas gambar), bergerak pelan.
 * - Berhenti total saat tab tidak terlihat dan saat prefers-reduced-motion.
 */
export default function AppBackground() {
  const pathname = usePathname();
  const theme = APP_THEMES[themeIdForPathname(pathname)];
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <div
      className="yh-app-bg"
      aria-hidden="true"
      data-app-bg={theme.id}
      data-paused={paused ? "true" : "false"}
    >
      <div className="yh-app-bg__photo" />
      <div className="yh-app-bg__veil" />
      <div className="yh-app-bg__aurora" />
    </div>
  );
}
