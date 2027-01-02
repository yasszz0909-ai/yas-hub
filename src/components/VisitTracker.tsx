"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Mencatat satu tampilan halaman per navigasi. Tidak mengirim cookie, ID
 * pengguna, atau isi query; hanya path (tanpa query) agar penghitung kunjungan
 * tetap berfungsi tanpa layanan analitik pihak ketiga.
 */
export default function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/api/")) return;
    const controller = new AbortController();
    fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
      signal: controller.signal,
    }).catch(() => {
      // Penghitung tidak boleh mengganggu halaman.
    });
    return () => controller.abort();
  }, [pathname]);

  return null;
}
