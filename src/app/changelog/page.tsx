"use client";

import { useEffect, useState } from "react";
import { History, Sparkles } from "lucide-react";

interface ChangelogVersion {
  version: string;
  date: string;
  changes: string[];
}

const SEEN_KEY = "yas-hub:changelog-seen-version";

export default function ChangelogPage() {
  const [versions, setVersions] = useState<ChangelogVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/changelog", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { versions: [] }))
      .then((payload: { versions?: ChangelogVersion[] }) => {
        if (!active) return;
        const list = payload.versions ?? [];
        setVersions(list);
        const latest = list[0]?.version;
        if (latest) {
          try {
            const seen = window.localStorage.getItem(SEEN_KEY);
            setIsNew(seen !== latest);
            window.localStorage.setItem(SEEN_KEY, latest);
          } catch {
            setIsNew(false);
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

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
              <History className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Changelog
            </h1>
            {isNew && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--yh-accent)] px-2.5 py-1 text-xs font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Baru
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Riwayat perubahan dan rilis Yas-Hub.
          </p>
        </header>

        {loading ? (
          <p className="text-sm text-[var(--yh-text-secondary)]">Memuat changelog...</p>
        ) : versions.length === 0 ? (
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)]">
            <p className="text-sm text-[var(--yh-text-secondary)]">Changelog belum tersedia.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {versions.map((version) => (
              <article
                key={version.version}
                className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)]"
              >
                <header className="mb-3 flex items-baseline gap-2">
                  <h2 className="text-lg font-bold text-[var(--yh-text-primary)]">
                    {version.version}
                  </h2>
                  {version.date && (
                    <span className="text-xs text-[var(--yh-text-muted)]">{version.date}</span>
                  )}
                </header>
                {version.changes.length > 0 ? (
                  <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--yh-text-secondary)]">
                    {version.changes.map((change, index) => (
                      <li key={index}>{change}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[var(--yh-text-secondary)]">Tidak ada detail perubahan.</p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}