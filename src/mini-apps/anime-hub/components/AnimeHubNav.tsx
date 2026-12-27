"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, CalendarDays, House, Library, Play } from "lucide-react";

const ITEMS = [
  {
    href: "/apps/anime-hub",
    label: "Beranda",
    icon: House,
  },
  {
    href: "/apps/anime-hub/katalog",
    label: "Katalog",
    icon: Library,
  },
  {
    href: "/apps/anime-hub/jadwal",
    label: "Jadwal",
    icon: CalendarDays,
  },
  {
    href: "/apps/anime-hub/pustaka",
    label: "Pustaka",
    icon: Bookmark,
  },
] as const;

export default function AnimeHubNav() {
  const pathname = usePathname();
  const isDetailPath = /^\/apps\/anime-hub\/\d+/.test(pathname);

  return (
    <nav className="ah-nav" aria-label="Navigasi AnimeHub">
      <Link href="/apps/anime-hub" className="ah-nav-brand">
        <span className="ah-nav-brand-icon" aria-hidden="true">
          <Play className="h-3.5 w-3.5 fill-current" />
        </span>
        <span>AnimeHub</span>
      </Link>

      <div className="ah-nav-tabs">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/apps/anime-hub"
              ? pathname === item.href
              : pathname.startsWith(item.href) ||
                (item.href.endsWith("/katalog") && isDetailPath);

          return (
            <Link
              key={item.href}
              href={item.href}
              className="ah-nav-tab"
              data-active={active ? "true" : undefined}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
