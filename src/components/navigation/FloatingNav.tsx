"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  Bell,
  Compass,
  Grid2x2,
  Home,
  Layout,
  Menu,
  Settings,
  Shield,
  User,
  X,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  role?: "admin" | "developer";
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/apps", label: "Jelajahi MiniApp", icon: Compass },
  { href: "/stories", label: "Stories", icon: Layout },
  { href: "/akun", label: "Akun", icon: User },
  { href: "/admin", label: "Admin Center", icon: Shield, role: "admin" },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];

export function FloatingNav({ userRole }: { userRole?: string | null }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const items = NAV_ITEMS.filter(
    (item) => !item.role || item.role === userRole,
  );

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  const handleClick = (href: string) => {
    router.push(href);
    setOpen(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Main toggle button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={
          "w-14 h-14 rounded-full " +
          "bg-[var(--yh-btn-primary-bg)] " +
          "text-[var(--yh-btn-primary-fg)] " +
          "shadow-[var(--yh-shadow-card)] " +
          "flex items-center justify-center " +
          "transition-all duration-300 " +
          "hover:scale-110 " +
          "focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] focus-visible:outline-offset-2"
        }
        aria-label={open ? "Tutup navigasi" : "Buka navigasi"}
        aria-expanded={open}
      >
        {open ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Menu className="h-6 w-6" aria-hidden="true" />
        )}
      </button>

      {/* Navigation items - revealed in a vertical stack when open */}
      {open && (
        <div
          className="absolute bottom-[100px] right-0 flex flex-col items-end gap-3 pb-2"
          role="menu"
          aria-label="Navigasi cepat"
        >
          {items.map((item) => {
            const active = isActive(item.href);
            const btnClass =
              "w-12 h-12 rounded-full " +
              "border border-[var(--yh-border-surface)] " +
              "bg-[var(--yh-bg-card)] " +
              "text-[var(--yh-text-primary)] " +
              "shadow-[var(--yh-shadow-card)] " +
              "flex items-center justify-center " +
              "transition-all duration-200 " +
              "hover:scale-105 hover:border-[var(--yh-accent)] " +
              "focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] focus-visible:outline-offset-2 " +
              (active
                ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)] border-[var(--yh-accent)]"
                : "");

            return (
              <button
                key={item.href}
                type="button"
                onClick={() => handleClick(item.href)}
                role="menuitem"
                className={btnClass}
                title={item.label}
              >
                <item.icon className="h-5 w-5" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
