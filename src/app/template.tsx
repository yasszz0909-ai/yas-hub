"use client";

import { ViewTransition, type ReactNode } from "react";

/**
 * Template dirender ulang setiap navigasi. React 19.3 + Next 16 menjalankan
 * `ViewTransition` di dalam transisi navigasi, jadi halaman lama benar-benar
 * animasi keluar (fade + geser naik) sebelum halaman baru masuk.
 *
 * Untuk peramban tanpa View Transitions API, kelas `yh-route-enter` tetap
 * memberi animasi masuk sederhana (dimatikan lewat @supports di motion.css).
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="yh-page-in" exit="yh-page-out" default="none">
      <div className="yh-route-enter">{children}</div>
    </ViewTransition>
  );
}
