"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  Compass,
  Grid2x2,
  Home,
  Layout,
  Menu,
  Settings,
  Shield,
  Smile,
  Sparkles,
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
  { href: "/apps", label: "MiniApps", icon: Grid2x2 },
  { href: "/stories", label: "Stories", icon: Sparkles },
  { href: "/akun", label: "Akun", icon: User },
  { href: "/admin", label: "Admin Center", icon: Shield, role: "admin" },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
  { href: "/maskot", label: "Maskot", icon: Smile },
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
      {/* Main toggle button - logo style */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="
          w-16 h-16 rounded-full
          bg-[var(--yh-btn-primary-bg)]
          text-[var(--yh-btn-primary-fg)]
          shadow-[var(--yh-shadow-card)]
          flex items-center justify-center
          transition-all duration-300
          hover:scale-110
          focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] focus-visible:outline-offset-2
        "
        aria-label={open ? "Tutup navigasi" : "Buka navigasi"}
        aria-expanded={open}
      >
        {open ? (
          <X className="h-7 w-7" aria-hidden="true" />
        ) : (
          <Layout className="h-7 w-7" aria-hidden="true" />
        )}
      </button>

      {/* Navigation items - revealed when open */}
      {open && (
        <div
          className="absolute bottom-[110px] right-0 flex flex-col items-end gap-4 pb-4"
          role="menu"
          aria-label="Navigasi cepat"
        >
          {items.map((item) => {
            const active = isActive(item.href);
            const btnClass =
              "w-14 h-14 rounded-full " +
              "border border-[var(--yh-border-surface)] " +
              "bg-[var(--yh-bg-card)] " +
              "text-[var(--yh-text-primary)] " +
              "shadow-[var(--yh-shadow-card)] " +
              "flex flex-col items-center justify-center gap-1 " +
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
                <span className="text-[10px] font-medium leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
