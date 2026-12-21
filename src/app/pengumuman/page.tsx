"use client";

import { useEffect, useState } from "react";
import { Megaphone } from "lucide-react";

interface Announcement {
  id: string;
  title: string;
  body: string;
  level: "info" | "warning" | "critical";
  starts_at: string;
  ends_at: string | null;
}

export default function PengumumanPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch("/api/announcements", { cache: "no-store" });
          if (res.ok) {
            const payload = (await res.json()) as { data?: Announcement[] };
            setItems(payload.data ?? []);
          }
        } finally {
          setLoading(false);
        }
      })();
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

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
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4"
              >
                <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">{item.title}</h2>
                <p className="mt-1 text-xs text-[var(--yh-text-secondary)]">{item.body}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}