"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";

import { MarkdownLite } from "@/lib/markdown-lite";

interface Announcement {
  id: string;
  title: string;
  content: string;
  content_format?: string | null;
  category?: string | null;
  severity: "info" | "warning" | "success" | "critical";
  cta_label?: string | null;
  cta_url?: string | null;
}

const DISMISS_KEY = "yh-dismissed-announcements";

function getDismissed(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === "string"));
  } catch {
    return new Set();
  }
}

function saveDismissed(ids: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DISMISS_KEY, JSON.stringify(Array.from(ids).slice(-100)));
  } catch {
    // ignore
  }
}

export default function AnnouncementBanner() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const pathname = usePathname();
  const appSlug = /^\/apps\/([^/]+)/.exec(pathname ?? "")?.[1] ?? "";

  useEffect(() => {
    const t = window.setTimeout(() => setDismissed(getDismissed()), 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const endpoint = appSlug
          ? `/api/announcements?app=${encodeURIComponent(appSlug)}`
          : "/api/announcements";
        const res = await fetch(endpoint, { cache: "no-store" });
        if (!res.ok) return;
        const payload = (await res.json()) as { data?: Announcement[] };
        if (active) setItems(payload.data ?? []);
      } catch {
        // ignore
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    const handleVisibility = () => {
      if (document.hidden) return;
      void load();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [appSlug]);

  const visible = items.filter((item) => !dismissed.has(item.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-2" role="status" aria-live="polite" aria-atomic="false">
      {visible.map((item) => {
        const tone =
          item.severity === "critical"
            ? "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
            : item.severity === "warning"
              ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              : item.severity === "success"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-primary)]";
        return (
          <div
            key={item.id}
            className={`flex items-start justify-between gap-3 rounded-[var(--yh-radius-control)] border px-4 py-3 text-sm yh-motion-rise ${tone}`}
          >
            <div className="flex min-w-0 items-start gap-2">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold">{item.title}</p>
                {item.content_format === "markdown" ? (
                  <MarkdownLite text={item.content} className="mt-0.5 space-y-1 text-xs opacity-90" />
                ) : (
                  <p className="mt-0.5 text-xs opacity-90">{item.content}</p>
                )}
                <Link
                  href={`/pengumuman?id=${item.id}`}
                  className="mt-1 inline-block text-xs font-semibold underline underline-offset-2 opacity-80 hover:opacity-100"
                >
                  Lihat pengumuman
                </Link>
                {item.cta_url ? (
                  <Link
                    href={item.cta_url}
                    className="ml-2 mt-1 inline-block rounded-full bg-[var(--yh-btn-primary-bg)] px-3 py-1 text-xs font-semibold text-[var(--yh-btn-primary-fg)]"
                  >
                    {item.cta_label || "Buka"}
                  </Link>
                ) : null}
                {item.category === "update" ? (
                  <Link
                    href="/changelog"
                    className="ml-2 mt-1 inline-block text-xs font-semibold underline underline-offset-2 opacity-80 hover:opacity-100"
                  >
                    Changelog
                  </Link>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              aria-label="Tutup pengumuman"
              onClick={() => {
                const next = new Set(dismissed);
                next.add(item.id);
                setDismissed(next);
                saveDismissed(next);
              }}
              className="shrink-0 cursor-pointer rounded p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}