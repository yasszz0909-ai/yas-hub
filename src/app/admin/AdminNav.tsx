"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/mini-apps", label: "MiniApps", exact: false },
  { href: "/admin/developers", label: "Developers", exact: false },
  { href: "/admin/submissions", label: "Submissions", exact: false },
  { href: "/admin/announcements", label: "Announcements", exact: false },
  { href: "/admin/changelog", label: "Changelog", exact: false },
  { href: "/admin/users", label: "Users", exact: false },
  { href: "/admin/status", label: "Status Katalog", exact: false },
  { href: "/admin/monitoring", label: "Monitoring", exact: false },
  { href: "/admin/audit-logs", label: "Audit Logs", exact: false },
] as const;

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin navigation" className="mb-8 flex flex-wrap gap-2">
      {ADMIN_NAV_ITEMS.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
                : "rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3.5 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
