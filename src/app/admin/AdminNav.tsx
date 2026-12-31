"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Blocks,
  Code2,
  Database,
  History,
  Inbox,
  LayoutDashboard,
  Megaphone,
  ScrollText,
  Users,
  type LucideIcon,
} from "lucide-react";

interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

interface AdminNavGroup {
  title: string;
  items: AdminNavItem[];
}

const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    title: "Pantau",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/monitoring", label: "Monitoring", icon: Activity },
      { href: "/admin/status", label: "Status Katalog", icon: Database },
    ],
  },
  {
    title: "Kelola",
    items: [
      { href: "/admin/mini-apps", label: "MiniApps", icon: Blocks },
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/developers", label: "Developers", icon: Code2 },
    ],
  },
  {
    title: "Konten",
    items: [
      { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
      { href: "/admin/changelog", label: "Changelog", icon: ScrollText },
      { href: "/admin/submissions", label: "Submissions", icon: Inbox },
    ],
  },
  {
    title: "Sistem",
    items: [{ href: "/admin/audit-logs", label: "Audit Logs", icon: History }],
  },
];

function isActive(pathname: string, item: AdminNavItem) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

/**
 * Navigasi admin: sidebar bergrup di layar besar, baris chip bergeser di layar
 * kecil. Semua ikon garis (Lucide), tanpa emoji.
 */
export default function AdminNav() {
  const pathname = usePathname();

  return (
    <>
      <nav aria-label="Navigasi admin" className="hidden space-y-5 lg:block">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--yh-text-muted)]">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={
                        active
                          ? "flex items-center gap-2.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-2.5 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)]"
                          : "flex items-center gap-2.5 rounded-[var(--yh-radius-control)] border border-transparent px-2.5 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-border-surface)] hover:bg-[var(--yh-bg-secondary)] hover:text-[var(--yh-text-primary)]"
                      }
                    >
                      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <nav
        aria-label="Navigasi admin (ringkas)"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden"
      >
        {ADMIN_NAV_GROUPS.flatMap((group) => group.items).map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)]"
                  : "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-secondary)]"
              }
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
