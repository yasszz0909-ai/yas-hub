"use client";

import Link from "next/link";
import { Megaphone } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";

import { MarkdownLite } from "@/lib/markdown-lite";

interface Announcement {
  id: string;
  title: string;
  content: string;
  content_format?: string | null;
  severity: "info" | "warning" | "success" | "critical";
  category?: string;
  is_pinned?: boolean;
  cta_label?: string | null;
  cta_url?: string | null;
  starts_at: string | null;
  ends_at: string | null;
}

const PAGE_SIZE = 10;

const SEVERITY_CLASS: Record<string, string> = {
  info: "bg-sky-500/15 text-sky-400",
  warning: "bg-amber-500/15 text-amber-400",
  success: "bg-emerald-500/15 text-emerald-400",
  critical: "bg-red-500/15 text-red-400",
};

const SEVERITY_LABEL: Record<string, string> = {
  info: "Info",
  warning: "Peringatan",
  success: "Sukses",
  critical: "Penting",
};

function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

function PengumumanContent() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawPage = Number(searchParams.get("page") ?? "1");
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const highlightId = searchParams.get("id");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/announcements", { cache: "no-store" });
        if (res.ok) {
          const payload = (await res.json()) as { data?: Announcement[] };
          if (active) setItems(payload.data ?? []);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE),
    [items, current],
  );

  const setParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (!highlightId || loading) return;
    const target = document.getElementById(`announcement-${highlightId}`);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightId, loading]);

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header>
          <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
            <Megaphone className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
            Pengumuman
          </h1>
          <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
            Informasi terbaru untuk pengguna Yas-Hub.
          </p>
        </header>

        {loading ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">Memuat pengumuman...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">Belum ada pengumuman aktif.</p>
        ) : (
          <div className="space-y-3">
            {pageItems.map((item, index) => (
              <article
                key={item.id}
                id={`announcement-${item.id}`}
                style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
                className={`yh-enter-item rounded-[var(--yh-radius-card)] border bg-[var(--yh-bg-card)] p-4 ${
                  highlightId === item.id
                    ? "border-[var(--yh-accent)] ring-2 ring-[var(--yh-accent-soft)]"
                    : "border-[var(--yh-border-surface)]"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      SEVERITY_CLASS[item.severity] ?? SEVERITY_CLASS.info
                    }`}
                  >
                    {SEVERITY_LABEL[item.severity] ?? "Info"}
                  </span>
                  {item.is_pinned ? (
                    <span className="rounded-full bg-[var(--yh-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--yh-accent-text)]">
                      Disematkan
                    </span>
                  ) : null}
                  <span className="text-[11px] text-[var(--yh-text-muted)]">
                    {formatDate(item.starts_at)}
                  </span>
                </div>
                <h2 className="mt-2 text-sm font-semibold text-[var(--yh-text-primary)]">
                  {item.title}
                </h2>
                {item.content_format === "markdown" ? (
                  <MarkdownLite
                    text={item.content}
                    className="mt-1 space-y-1.5 text-xs leading-relaxed text-[var(--yh-text-secondary)]"
                  />
                ) : (
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[var(--yh-text-secondary)]">
                    {item.content}
                  </p>
                )}
                {item.cta_url ? (
                  <Link
                    href={item.cta_url}
                    className="mt-2 inline-flex items-center rounded-full bg-[var(--yh-btn-primary-bg)] px-3 py-1 text-xs font-semibold text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)]"
                  >
                    {item.cta_label || "Buka"}
                  </Link>
                ) : null}
                {item.category === "update" ? (
                  <Link
                    href="/changelog"
                    className="ml-2 mt-2 inline-block text-xs font-semibold text-[var(--yh-accent-text)] underline underline-offset-2"
                  >
                    Lihat changelog
                  </Link>
                ) : null}
              </article>
            ))}
          </div>
        )}

        {!loading && totalPages > 1 ? (
          <nav className="flex items-center justify-between gap-2" aria-label="Navigasi halaman pengumuman">
            <button
              type="button"
              onClick={() => setParams({ page: String(Math.max(1, current - 1)) })}
              disabled={current <= 1}
              className="rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="text-xs text-[var(--yh-text-muted)]">
              Halaman {current} dari {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setParams({ page: String(Math.min(totalPages, current + 1)) })}
              disabled={current >= totalPages}
              className="rounded-full border border-[var(--yh-border-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-secondary)] disabled:opacity-40"
            >
              Berikutnya
            </button>
          </nav>
        ) : null}
      </div>
    </section>
  );
}

export default function PengumumanPage() {
  return (
    <Suspense
      fallback={
        <p className="px-4 pt-10 text-sm text-[var(--yh-text-secondary)]">
          Memuat pengumuman...
        </p>
      }
    >
      <PengumumanContent />
    </Suspense>
  );
}
