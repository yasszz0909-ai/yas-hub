"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, History, Rss, Search, Sparkles } from "lucide-react";

interface Entry {
  id: string;
  category: string;
  title: string;
  description: string | null;
  mini_app_id?: string | null;
}

interface VersionRow {
  version: string;
  release_date: string;
  description: string | null;
  is_major: boolean;
  entries: Entry[];
}

const SEEN_KEY = "yas-hub:changelog-seen-version";
const PAGE_SIZE = 10;

const CATEGORY_LABEL: Record<string, string> = {
  added: "Added",
  changed: "Changed",
  fixed: "Fixed",
  security: "Security",
  removed: "Removed",
  improvement: "Improvement",
  feature: "Feature",
  important: "Important",
};

const CATEGORY_CLASS: Record<string, string> = {
  added: "bg-emerald-500/15 text-emerald-500 dark:text-emerald-300",
  changed: "bg-sky-500/15 text-sky-500 dark:text-sky-300",
  fixed: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  security: "bg-red-500/15 text-red-500 dark:text-red-300",
  removed: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300",
  improvement: "bg-violet-500/15 text-violet-500 dark:text-violet-300",
  feature: "bg-fuchsia-500/15 text-fuchsia-500 dark:text-fuchsia-300",
  important: "bg-orange-500/15 text-orange-600 dark:text-orange-300",
};

function formatDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

function ChangelogContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isNew, setIsNew] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const versionFilter = searchParams.get("version") ?? "";
  const query = searchParams.get("q") ?? "";
  const typeFilter = searchParams.get("type") ?? "";
  const appFilter = searchParams.get("app") ?? "";
  const rawPage = Number(searchParams.get("page") ?? "1");
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  useEffect(() => {
    let active = true;
    fetch("/api/changelog", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { versions: [] }))
      .then(async (payload: { versions?: VersionRow[] }) => {
        if (!active) return;
        const list = payload.versions ?? [];
        setVersions(list);
        const latest = list[0]?.version;
        if (latest) {
          try {
            const seenKey = `yh-changelog-viewed:${latest}`;
            if (!window.sessionStorage.getItem(seenKey)) {
              window.sessionStorage.setItem(seenKey, "1");
              void fetch("/api/changelog/views", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ version: latest }),
              }).catch(() => {});
            }
          } catch {
            // sessionStorage tidak tersedia
          }
        }
        if (latest) {
          let serverSeen: string | null = null;
          let authenticated = false;
          try {
            const seenRes = await fetch("/api/changelog/seen", { cache: "no-store" });
            if (seenRes.ok) {
              const seenPayload = (await seenRes.json()) as { seen?: string | null };
              serverSeen = seenPayload.seen ?? null;
              authenticated = true;
            }
          } catch {
            // fallback ke penyimpanan lokal
          }
          try {
            const localSeen = window.localStorage.getItem(SEEN_KEY);
            if (active) setIsNew((serverSeen ?? localSeen) !== latest);
            window.localStorage.setItem(SEEN_KEY, latest);
          } catch {
            if (active) setIsNew(false);
          }
          if (authenticated) {
            void fetch("/api/changelog/seen", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ version: latest }),
            }).catch(() => {});
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      }
      if (!("page" in updates)) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const categories = useMemo(
    () => Array.from(new Set(versions.flatMap((v) => v.entries.map((e) => e.category)))),
    [versions],
  );
  const appIds = useMemo(
    () =>
      Array.from(
        new Set(
          versions.flatMap((v) =>
            v.entries.map((e) => e.mini_app_id).filter((value): value is string => Boolean(value)),
          ),
        ),
      ),
    [versions],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const hasFilter = Boolean(needle || typeFilter || appFilter);
    return versions
      .filter((v) => !versionFilter || v.version === versionFilter)
      .map((v) => ({
        ...v,
        entries: v.entries.filter(
          (entry) =>
            (!typeFilter || entry.category === typeFilter) &&
            (!appFilter || (entry.mini_app_id ?? "") === appFilter) &&
            (!needle ||
              `${entry.title} ${entry.description ?? ""}`.toLowerCase().includes(needle)),
        ),
      }))
      .filter((v) => !hasFilter || v.entries.length > 0);
  }, [versions, versionFilter, query, typeFilter, appFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageItems = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => {
      const hash = window.location.hash;
      if (!hash) return;
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) target.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [loading, current, versionFilter, query, typeFilter, appFilter]);

  const copyLink = async (version: string, entryId: string) => {
    const url = `${window.location.origin}/changelog?version=${encodeURIComponent(version)}#entry-${entryId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(entryId);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // clipboard tidak tersedia
    }
  };

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
              <History className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Changelog
            </h1>
            {isNew ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--yh-accent)] px-2.5 py-1 text-xs font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Baru
              </span>
            ) : null}
          </div>
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Riwayat perubahan dan rilis Yas-Hub.
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative flex-1 min-w-[200px]">
            <span className="sr-only">Cari di changelog</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(event) => setParams({ q: event.target.value })}
              placeholder="Cari perubahan…"
              className="w-full rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] py-2 pl-9 pr-4 text-sm text-[var(--yh-text-primary)] outline-none focus:border-[var(--yh-accent)]"
            />
          </label>
          <Link
            href="/changelog/rss.xml"
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--yh-border-surface)] px-3 py-2 text-xs font-semibold text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)]"
          >
            <Rss className="h-3.5 w-3.5" aria-hidden="true" />
            RSS
          </Link>
        </div>

        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setParams({ type: null })}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                typeFilter === ""
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                  : "border-[var(--yh-border-surface)] text-[var(--yh-text-muted)]"
              }`}
            >
              Semua
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() =>
                  setParams({ type: typeFilter === category ? null : category })
                }
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  typeFilter === category
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    : "border-[var(--yh-border-surface)] text-[var(--yh-text-muted)]"
                }`}
              >
                {CATEGORY_LABEL[category] ?? category}
              </button>
            ))}
          </div>
        ) : null}

        {appIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--yh-text-muted)]">
            <label htmlFor="changelog-app-filter" className="font-semibold">
              MiniApp
            </label>
            <select
              id="changelog-app-filter"
              value={appFilter}
              onChange={(event) => setParams({ app: event.target.value || null })}
              className="rounded-full border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-2.5 py-1 text-xs text-[var(--yh-text-primary)]"
            >
              <option value="">Semua</option>
              {appIds.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {versionFilter ? (
          <p className="text-xs text-[var(--yh-text-secondary)]">
            Menampilkan versi <strong>{versionFilter}</strong>.{" "}
            <button
              type="button"
              onClick={() => setParams({ version: null })}
              className="font-semibold text-[var(--yh-accent-text)] underline"
            >
              Tampilkan semua
            </button>
          </p>
        ) : null}

        {loading ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">Memuat changelog...</p>
        ) : pageItems.length === 0 ? (
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6">
            <p className="text-sm text-[var(--yh-text-secondary)]">
              {versions.length === 0
                ? "Changelog belum tersedia."
                : "Tidak ada perubahan yang cocok dengan filter."}
            </p>
          </div>
        ) : (
          <div className="yh-motion-stagger space-y-4">
            {pageItems.map((version, index) => (
              <article
                key={version.version}
                style={{ animationDelay: `${Math.min(index, 8) * 32}ms` }}
                className="yh-enter-item relative rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)]"
              >
                <span
                  aria-hidden="true"
                  className="absolute left-6 top-0 h-1 w-10 rounded-full bg-[var(--yh-accent)]"
                />
                <header className="mb-3 flex flex-wrap items-baseline gap-2">
                  <h2 className="font-mono text-lg font-bold text-[var(--yh-text-primary)]">
                    v{version.version}
                  </h2>
                  {version.is_major ? (
                    <span className="rounded-full bg-[var(--yh-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--yh-accent-text)]">
                      Major
                    </span>
                  ) : null}
                  <span className="text-xs text-[var(--yh-text-muted)]">
                    {formatDate(version.release_date)}
                  </span>
                </header>
                {version.description ? (
                  <p className="mb-2 text-sm text-[var(--yh-text-secondary)]">{version.description}</p>
                ) : null}
                {version.entries.length > 0 ? (
                  <ul className="space-y-2">
                    {version.entries.map((entry) => (
                      <li
                        key={entry.id}
                        id={`entry-${entry.id}`}
                        className="scroll-mt-24 rounded-[var(--yh-radius-control)] p-1.5 text-sm text-[var(--yh-text-secondary)]"
                      >
                        <div className="flex flex-wrap items-start gap-2">
                          <span
                            className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              CATEGORY_CLASS[entry.category] ?? CATEGORY_CLASS.changed
                            }`}
                          >
                            {CATEGORY_LABEL[entry.category] ?? entry.category}
                          </span>
                          <span className="font-medium text-[var(--yh-text-primary)]">
                            {entry.title}
                          </span>
                          {entry.mini_app_id ? (
                            <span className="rounded-full border border-[var(--yh-border-surface)] px-2 py-0.5 text-[10px] text-[var(--yh-text-muted)]">
                              {entry.mini_app_id}
                            </span>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => void copyLink(version.version, entry.id)}
                            aria-label={`Salin tautan entri ${entry.title}`}
                            className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-[var(--yh-text-muted)] hover:text-[var(--yh-accent-text)]"
                          >
                            {copiedId === entry.id ? (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {copiedId === entry.id ? "Tersalin" : "Salin link"}
                          </button>
                        </div>
                        {entry.description ? (
                          <p className="mt-1 pl-1 text-xs leading-relaxed">{entry.description}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[var(--yh-text-secondary)]">Tidak ada detail perubahan.</p>
                )}
              </article>
            ))}
          </div>
        )}

        {!loading && totalPages > 1 ? (
          <nav className="flex items-center justify-between gap-2" aria-label="Navigasi halaman changelog">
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

export default function ChangelogPage() {
  return (
    <Suspense
      fallback={
        <p className="px-4 pt-10 text-sm text-[var(--yh-text-secondary)]">Memuat changelog...</p>
      }
    >
      <ChangelogContent />
    </Suspense>
  );
}
