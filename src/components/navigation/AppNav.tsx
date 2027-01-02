"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";

import { AppIcon } from "@/components/icons/AppIcon";
import { getAvailableMiniApps } from "@/mini-apps/registry";
import { navLabel, t, type Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/use-locale";
import CommandPalette, { openCommandPalette } from "./CommandPalette";
import { isNavActive, MOBILE_NAV_ITEMS, NAV_GROUPS } from "./nav-config";

const GROUP_KEYS: Record<string, string> = {
  utama: "nav.group.main",
  "mini-app": "nav.group.miniapp",
  akun: "nav.group.account",
  admin: "nav.group.admin",
};

function groupLabel(locale: Locale, id: string, fallback: string): string {
  const key = GROUP_KEYS[id];
  return key ? t(locale, key) : fallback;
}

const STORAGE_KEY = "yas-hub:sidebar-collapsed";

const TOUR_TARGETS: Record<string, string> = {
  "/apps": "nav-apps",
  "/favorit": "nav-favorit",
  "/pengaturan": "nav-pengaturan",
};
const SIDEBAR_EXPANDED = "15rem";
const SIDEBAR_COLLAPSED = "4.5rem";

export default function AppNav() {
  const pathname = usePathname();
  const [locale, changeLocale] = useLocale();
  const [collapsed, setCollapsed] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const availableApps = getAvailableMiniApps();

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/apps")) setAppsOpen(true);
  }, [pathname]);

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

  return (
    <>
      {/* Sidebar desktop */}
      <aside
        aria-label="Navigasi utama"
        className="fixed bottom-3 left-3 top-20 z-30 hidden flex-col overflow-hidden rounded-3xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] backdrop-saturate-150 transition-[width] duration-200 ease-out motion-reduce:transition-none lg:flex"
        style={{
          width: collapsed
            ? "calc(4.5rem - 0.75rem)"
            : "calc(15rem - 0.75rem)",
          viewTransitionName: "yh-sidebar",
        }}
      >
        <div className="flex items-center justify-between px-3 py-3">
          {!collapsed ? (
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
              {t(locale, "nav.menu")}
            </span>
          ) : null}
          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => changeLocale(locale === "id" ? "en" : "id")}
              aria-label={locale === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia"}
              title={locale === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia"}
              className="rounded-[var(--yh-radius-control)] px-1.5 py-1 text-[10px] font-bold text-[var(--yh-text-muted)] hover:bg-[var(--yh-bg-secondary)] hover:text-[var(--yh-text-primary)]"
            >
              {locale === "id" ? "ID" : "EN"}
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
              aria-expanded={!collapsed}
              className="rounded-[var(--yh-radius-control)] p-1.5 text-[var(--yh-text-muted)] hover:bg-[var(--yh-bg-secondary)] hover:text-[var(--yh-text-primary)]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="px-2 pb-1">
          <button
            type="button"
            onClick={openCommandPalette}
            title="Cari cepat (Ctrl+K)"
            aria-label="Cari cepat"
            className="flex w-full items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)] px-2.5 py-2 text-left text-xs text-[var(--yh-text-muted)] transition-[border-color,box-shadow] hover:border-[var(--yh-accent)] hover:shadow-[0_0_0_3px_var(--yh-accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed ? (
              <>
                <span className="flex-1">{t(locale, "nav.quickSearch")}…</span>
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
                  {groupLabel(locale, group.id, group.label)}
                </p>
              ) : (
                <div className="mx-2 mb-2 border-t border-[var(--yh-border-surface)]" aria-hidden="true" />
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <SideLink
                      href={item.href}
                      label={navLabel(locale, item.href, item.label)}
                      icon={
                        <item.icon
                          className="h-[18px] w-[18px] shrink-0"
                          aria-hidden="true"
                        />
                      }
                      active={isNavActive(pathname, item)}
                      collapsed={collapsed}
                      tourId={TOUR_TARGETS[item.href]}
                    />
                  </li>
                ))}
              </ul>

              {group.id === "mini-app" && !collapsed ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAppsOpen((value) => !value)}
                    aria-expanded={appsOpen}
                    aria-controls="sidebar-miniapp-list"
                    className="mt-0.5 flex w-full items-center gap-2 rounded-[var(--yh-radius-control)] px-2.5 py-2 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:bg-[var(--yh-bg-secondary)] hover:text-[var(--yh-text-primary)]"
                  >
                    {appsOpen ? (
                      <ChevronDown className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    )}
                    <span className="flex-1 truncate text-left">{t(locale, "nav.appsSection")}</span>
                    <span className="text-[11px] text-[var(--yh-text-muted)]">
                      {availableApps.length}
                    </span>
                  </button>
                  {appsOpen ? (
                    <ul id="sidebar-miniapp-list" className="space-y-0.5">
                      {availableApps.map((app) => {
                        const href = `/apps/${app.slug}`;
                        const active =
                          pathname === href || pathname.startsWith(`${href}/`);
                        return (
                          <li key={app.slug}>
                            <SideLink
                              href={href}
                              label={app.name}
                              icon={<AppIcon name={app.icon} size={16} />}
                              active={active}
                              collapsed={false}
                              sub
                            />
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </>
              ) : null}
            </div>
          ))}
        </nav>
      </aside>

      {/* Bottom nav mobile — selalu tampil */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] lg:hidden"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
          viewTransitionName: "yh-bottom-nav",
        }}
      >
        <ul className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-1.5">
          {MOBILE_NAV_ITEMS.slice(0, 2).map((item) => (
            <MobileItem
              key={item.href}
              item={item}
              pathname={pathname}
              label={navLabel(locale, item.href, item.label)}
            />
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
            <MobileItem
              key={item.href}
              item={item}
              pathname={pathname}
              label={navLabel(locale, item.href, item.label)}
            />
          ))}
        </ul>
      </nav>

      <CommandPalette />
    </>
  );
}

function SideLink({
  href,
  label,
  icon,
  active,
  collapsed,
  sub = false,
  tourId,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  collapsed: boolean;
  sub?: boolean;
  tourId?: string;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      data-tour={tourId}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={`relative flex items-center gap-2.5 rounded-[var(--yh-radius-control)] font-medium transition-[color,background-color,transform] duration-200 hover:translate-x-0.5 ${
        sub ? "py-1.5 pl-4 pr-2.5 text-[13px]" : "px-2.5 py-2 text-sm"
      } ${
        active
          ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
          : "text-[var(--yh-text-secondary)] hover:bg-[var(--yh-bg-secondary)] hover:text-[var(--yh-text-primary)]"
      }`}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-[var(--yh-accent)]"
        />
      ) : null}
      <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        {icon}
      </span>
      {!collapsed ? <span className="truncate">{label}</span> : null}
    </Link>
  );
}

function MobileItem({
  item,
  pathname,
  label,
}: {
  item: (typeof MOBILE_NAV_ITEMS)[number];
  pathname: string;
  label: string;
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
        {label}
      </Link>
    </li>
  );
}
