"use client";

import type { ReactNode } from "react";

/**
 * Template dirender ulang setiap navigasi, jadi kelas `yh-route-enter`
 * memberi transisi masuk pada semua halaman tanpa perlu mendaftar rute.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="yh-route-enter">{children}</div>;
}
