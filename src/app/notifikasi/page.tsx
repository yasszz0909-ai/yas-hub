"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Clapperboard, SlidersHorizontal, Trash2 } from "lucide-react";

import EpisodeAlerts from "./episode-alerts";

const NOTIFICATION_TYPES = [
  { id: "", label: "Semua" },
  { id: "system", label: "Sistem" },
  { id: "mini_app", label: "MiniApp" },
  { id: "security", label: "Keamanan" },
  { id: "story", label: "Story" },
  { id: "announcement", label: "Pengumuman" },
] as const;

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
}

interface NotificationPrefs {
  system_enabled: boolean;
  mini_app_enabled: boolean;
  security_enabled: boolean;
  story_enabled: boolean;
  announcement_enabled: boolean;
}

export default function NotifikasiPage() {
  const [tab, setTab] = useState<"inbox" | "prefs" | "episodes">("inbox");
  const [typeFilter, setTypeFilter] = useState("");
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    system_enabled: true,
    mini_app_enabled: true,
    security_enabled: true,
    story_enabled: true,
    announcement_enabled: true,
  });
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = typeFilter ? `?type=${encodeURIComponent(typeFilter)}` : "";
      const [listRes, prefRes] = await Promise.all([
        fetch(`/api/notifications${qs}`, { cache: "no-store" }),
        fetch("/api/notifications/preferences", { cache: "no-store" }),
      ]);
      if (listRes.ok) {
        const payload = (await listRes.json()) as {
          schemaReady?: boolean;
          data?: NotificationRow[];
        };
        setSchemaReady(payload.schemaReady !== false);
        setItems(payload.data ?? []);
      }
      if (prefRes.ok) {
        const payload = (await prefRes.json()) as { data?: NotificationPrefs };
        if (payload.data) setPrefs(payload.data);
      }
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const markAllRead = async () => {
    const res = await fetch("/api/notifications", { method: "PATCH" });
    if (res.ok) {
      setMessage("Semua notifikasi ditandai dibaca.");
      await load();
    }
  };

  const markRead = async (id: string) => {
    const res = await fetch(`/api/notifications/${id}`, { method: "PATCH" });
    if (res.ok) await load();
  };

  const remove = async (id: string) => {
    const res = await fetch(`/api/notifications/${id}`, { method: "DELETE" });
    if (res.ok) await load();
  };

  const savePrefs = async () => {
    setMessage("");
    const res = await fetch("/api/notifications/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(prefs),
    });
    if (res.ok) {
      setMessage("Preferensi notifikasi disimpan.");
    } else {
      setMessage("Gagal menyimpan preferensi (pastikan migrasi 20261218_009 sudah aktif).");
    }
  };

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
              <Bell className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Pusat Notifikasi
            </h1>
            <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
              Pembaruan sistem, MiniApp, keamanan, story, dan pengumuman.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("inbox")}
              className={`rounded-[var(--yh-radius-control)] px-3.5 py-2 text-xs font-medium ${
                tab === "inbox"
                  ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                  : "border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)]"
              }`}
            >
              Kotak Masuk
            </button>
            <button
              type="button"
              onClick={() => setTab("episodes")}
              className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] px-3.5 py-2 text-xs font-medium ${
                tab === "episodes"
                  ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                  : "border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)]"
              }`}
            >
              <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
              Episode
            </button>
            <button
              type="button"
              onClick={() => setTab("prefs")}
              className={`inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] px-3.5 py-2 text-xs font-medium ${
                tab === "prefs"
                  ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                  : "border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Preferensi
            </button>
          </div>
        </header>

        {message && (
          <div
            role="status"
            className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] px-4 py-3 text-sm text-[var(--yh-accent-text)]"
          >
            {message}
          </div>
        )}

        {tab === "inbox" ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {NOTIFICATION_TYPES.map((t) => (
                  <button
                    key={t.id || "all"}
                    type="button"
                    onClick={() => setTypeFilter(t.id)}
                    className={`rounded-[var(--yh-radius-control)] px-3 py-1 text-xs font-medium transition-colors ${
                      typeFilter === t.id
                        ? "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                        : "border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)]"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tandai Semua Dibaca
              </button>
            </div>

            {loading ? (
              <p className="text-sm text-[var(--yh-text-secondary)]">Memuat notifikasi...</p>
            ) : !schemaReady ? (
              <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 text-sm text-[var(--yh-text-secondary)]">
                Tabel <code>notifications</code> belum tersedia di Supabase. Tinjau lalu jalankan{" "}
                <code>supabase/migrations/20261218_009_notifications.sql</code>.
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-8 text-center text-sm text-[var(--yh-text-secondary)]">
                Belum ada notifikasi pada kategori ini.
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((n, index) => (
                  <div
                    key={n.id}
                    style={{ animationDelay: `${Math.min(index, 8) * 28}ms` }}
                    className={`yh-enter-item flex items-start justify-between gap-4 rounded-[var(--yh-radius-card)] border p-4 transition-colors ${
                      n.is_read
                        ? "border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)]"
                        : "border-[var(--yh-accent)]/40 bg-[var(--yh-accent-soft)]/50"
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
                        {n.type}
                      </p>
                      <h2 className="text-sm font-semibold text-[var(--yh-text-primary)]">
                        {n.title}
                      </h2>
                      {n.body && (
                        <p className="text-xs text-[var(--yh-text-secondary)]">{n.body}</p>
                      )}
                      {n.action_url && (
                        <Link
                          href={n.action_url}
                          className="inline-block text-xs font-medium text-[var(--yh-accent-text)] hover:underline"
                        >
                          Buka →
                        </Link>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      {!n.is_read && (
                        <button
                          type="button"
                          onClick={() => void markRead(n.id)}
                          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] px-2.5 py-1 text-xs text-[var(--yh-text-primary)]"
                        >
                          Dibaca
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void remove(n.id)}
                        aria-label="Hapus notifikasi"
                        className="rounded-[var(--yh-radius-control)] p-1.5 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : tab === "episodes" ? (
          <EpisodeAlerts />
        ) : (
          <div className="space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)]">
            <h2 className="text-lg font-bold text-[var(--yh-text-primary)]">
              Preferensi Kategori Notifikasi
            </h2>
            {(
              [
                ["system_enabled", "Sistem & Pembaruan Platform"],
                ["mini_app_enabled", "MiniApp & Status Pengajuan"],
                ["security_enabled", "Keamanan Akun"],
                ["story_enabled", "Stories"],
                ["announcement_enabled", "Pengumuman Admin"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between border-b border-[var(--yh-border-surface)] py-2.5 last:border-b-0"
              >
                <span className="text-sm text-[var(--yh-text-primary)]">{label}</span>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) =>
                    setPrefs((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--yh-accent)]"
                />
              </label>
            ))}
            <button
              type="button"
              onClick={() => void savePrefs()}
              className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)]"
            >
              Simpan Preferensi
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
