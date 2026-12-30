"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { useEffect, useState } from "react";

import { AppIcon } from "@/components/icons/AppIcon";
import { miniApps } from "@/mini-apps/registry";
import CommandPalette, { openCommandPalette } from "./CommandPalette";
import { isNavActive, MOBILE_NAV_ITEMS, NAV_GROUPS } from "./nav-config";

const STORAGE_KEY = "yas-hub:sidebar-collapsed";
const SIDEBAR_EXPANDED = "15rem";
const SIDEBAR_COLLAPSED = "4.5rem";

export default function AppNav() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--yh-sidebar-width",
      collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED,
    );
    try {
      window.localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setHidden(y > last && y > 96);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Sidebar desktop */}
      <aside
        aria-label="Navigasi utama"
        className="fixed bottom-0 left-0 top-16 z-30 hidden flex-col border-r border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] transition-[width] duration-200 ease-out motion-reduce:transition-none lg:flex"
        style={{ width: collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED }}
      >
        <div className="flex items-center justify-between px-3 py-3">
          {!collapsed ? (
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
              Navigasi
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
            aria-expanded={!collapsed}
            className="ml-auto rounded-[var(--yh-radius-control)] p-1.5 text-[var(--yh-text-muted)] hover:bg-[var(--yh-bg-secondary)] hover:text-[var(--yh-text-primary)]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="px-2 pb-1">
          <button
            type="button"
            onClick={openCommandPalette}
            title="Cari cepat (Ctrl+K)"
            className="flex w-full items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-2.5 py-2 text-left text-xs text-[var(--yh-text-muted)] hover:border-[var(--yh-accent)]"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed ? (
              <>
                <span className="flex-1">Cari cepat…</span>
                <kbd className="rounded border border-[var(--yh-border-surface)] px-1 py-0.5 text-[10px]">
                  Ctrl K
                </kbd>
              </>
            ) : null}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 pb-4" aria-label="Menu utama">
          {NAV_GROUPS.map((group) => (
            <div key={group.id} className="mt-3">
              {!collapsed ? (
                <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                  {group.label}
                </p>
              ) : (
                <div className="mx-2 mb-2 border-t border-[var(--yh-border-surface)]" aria-hidden="true" />
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isNavActive(pathname, item);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={false}
                        aria-current={active ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                        className={`flex items-center gap-2.5 rounded-[var(--yh-radius-control)] px-2.5 py-2 text-sm font-medium transition-colors ${
                          active
                            ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                            : "text-[var(--yh-text-secondary)] hover:bg-[var(--yh-bg-secondary)] hover:text-[var(--yh-text-primary)]"
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {group.id === "mini-app" ? (
                <ul
                  className={`mt-1 space-y-0.5 ${
                    collapsed ? "" : "ml-3 border-l border-[var(--yh-border-surface)] pl-2"
                  }`}
                >
                  {miniApps.map((app) => {
                    const href = `/apps/${app.slug}`;
                    const active = pathname === href || pathname.startsWith(`${href}/`);
                    return (
                      <li key={app.slug}>
                        <Link
                          href={href}
                          prefetch={false}
                          aria-current={active ? "page" : undefined}
                          title={collapsed ? app.name : undefined}
                          className={`flex items-center gap-2 rounded-[var(--yh-radius-control)] px-2 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                              : "text-[var(--yh-text-muted)] hover:bg-[var(--yh-bg-secondary)] hover:text-[var(--yh-text-primary)]"
                          }`}
                        >
                          <AppIcon name={app.icon} size={16} />
                          {!collapsed ? <span className="truncate">{app.name}</span> : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          ))}
        </nav>
      </aside>

      {/* Bottom nav mobile */}
      <nav
        aria-label="Navigasi bawah"
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] transition-transform duration-200 ease-out motion-reduce:transition-none lg:hidden ${
          hidden ? "translate-y-full" : "translate-y-0"
        }`}
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-1.5">
          {MOBILE_NAV_ITEMS.slice(0, 2).map((item) => (
            <MobileItem key={item.href} item={item} pathname={pathname} />
          ))}
          <li className="flex justify-center">
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label="Buka pencarian cepat"
              className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] shadow-[var(--yh-shadow-card)]"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
          </li>
          {MOBILE_NAV_ITEMS.slice(2).map((item) => (
            <MobileItem key={item.href} item={item} pathname={pathname} />
          ))}
        </ul>
      </nav>

      <CommandPalette />
    </>
  );
}

function MobileItem({
  item,
  pathname,
}: {
  item: (typeof MOBILE_NAV_ITEMS)[number];
  pathname: string;
}) {
  const active = isNavActive(pathname, item);
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        prefetch={false}
        aria-current={active ? "page" : undefined}
        className={`flex flex-col items-center gap-0.5 rounded-[var(--yh-radius-control)] px-1 py-1 text-[10px] font-semibold ${
          active ? "text-[var(--yh-accent-text)]" : "text-[var(--yh-text-muted)]"
        }`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
        {item.label}
      </Link>
    </li>
  );
}
