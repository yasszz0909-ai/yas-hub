"use client";

import { Search, CornerDownLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { AppIcon } from "@/components/icons/AppIcon";
import { getRoute, miniApps } from "@/mini-apps/registry";
import { NAV_GROUPS } from "./nav-config";

export const OPEN_PALETTE_EVENT = "yas-hub:open-command-palette";

export function openCommandPalette() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}

type PaletteEntry = {
  id: string;
  label: string;
  sub: string;
  href: string;
  group: string;
  icon: ReactNode;
};

function buildEntries(): PaletteEntry[] {
  const pages: PaletteEntry[] = NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => {
      const Icon = item.icon;
      return {
        id: `page:${item.href}`,
        label: item.label,
        sub: item.description ?? group.label,
        href: item.href,
        group: "Halaman",
        icon: <Icon className="h-[18px] w-[18px]" aria-hidden="true" />,
      };
    }),
  );

  const apps: PaletteEntry[] = miniApps.map((app) => ({
    id: `app:${app.slug}`,
    label: app.name,
    sub: app.description ?? app.category,
    href: getRoute(app.slug),
    group: "MiniApp",
    icon: <AppIcon name={app.icon} size={18} />,
  }));

  return [...pages, ...apps];
}

export default function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<Element | null>(null);

  const entries = useMemo(() => buildEntries(), []);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return entries.slice(0, 14);
    return entries
      .filter((entry) => `${entry.label} ${entry.sub} ${entry.group}`.toLowerCase().includes(needle))
      .slice(0, 14);
  }, [entries, query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement;
    setQuery("");
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(timer);
      if (restoreRef.current instanceof HTMLElement) restoreRef.current.focus();
    };
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(results.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = results[activeIndex];
      if (target) go(target.href);
    }
  };

  if (!open) return null;

  let lastGroup = "";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-[var(--yh-border-surface)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--yh-text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Cari halaman atau MiniApp…"
            aria-label="Cari halaman atau MiniApp"
            className="w-full bg-transparent text-sm text-[var(--yh-text-primary)] outline-none placeholder:text-[var(--yh-text-muted)]"
          />
          <kbd className="hidden rounded border border-[var(--yh-border-surface)] px-1.5 py-0.5 text-[10px] text-[var(--yh-text-muted)] sm:block">
            Esc
          </kbd>
        </div>

        <ul className="max-h-[55vh] overflow-y-auto p-2" role="listbox" aria-label="Hasil pencarian">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-[var(--yh-text-secondary)]">
              Tidak ada hasil untuk &ldquo;{query.trim()}&rdquo;.
            </li>
          ) : (
            results.map((entry, index) => {
              const showGroup = entry.group !== lastGroup;
              lastGroup = entry.group;
              return (
                <li key={entry.id}>
                  {showGroup ? (
                    <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-text-muted)]">
                      {entry.group}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => go(entry.href)}
                    className={`flex w-full items-center gap-3 rounded-[var(--yh-radius-control)] px-3 py-2 text-left ${
                      index === activeIndex
                        ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                        : "text-[var(--yh-text-primary)]"
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-secondary)]">
                      {entry.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{entry.label}</span>
                      <span className="block truncate text-xs text-[var(--yh-text-muted)]">{entry.sub}</span>
                    </span>
                    {index === activeIndex ? (
                      <CornerDownLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
