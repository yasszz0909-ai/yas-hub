"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { BookOpen, Code2, Send, ShieldAlert } from "lucide-react";
import { useAuth } from "@/app/providers";

interface DeveloperProfile {
  user_id: string;
  display_name: string;
  handle: string | null;
  bio: string;
  website_url: string | null;
  verification_status: "pending" | "approved" | "suspended" | "rejected";
  is_active: boolean;
  review_note: string | null;
}

export default function DeveloperPortalPage() {
  const { user, refreshRoleStatus } = useAuth();
  const [profile, setProfile] = useState<DeveloperProfile | null>(null);
  const [schemaReady, setSchemaReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/developer/profile", { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        schemaReady?: boolean;
        data?: DeveloperProfile | null;
      };
      setSchemaReady(payload.schemaReady !== false);
      if (payload.data) {
        setProfile(payload.data);
        setDisplayName(payload.data.display_name);
        setHandle(payload.data.handle || "");
        setBio(payload.data.bio || "");
        setWebsiteUrl(payload.data.website_url || "");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadProfile(), 0);
    return () => window.clearTimeout(t);
  }, [loadProfile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage("");

    try {
      const res = await fetch("/api/developer/profile", {
        method: profile ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          handle: handle.trim(),
          bio: bio.trim(),
          websiteUrl: websiteUrl.trim(),
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        data?: DeveloperProfile;
        error?: string;
      };
      if (!res.ok) {
        setMessage(payload.error || "Gagal menyimpan profil developer.");
        return;
      }
      if (payload.data) setProfile(payload.data);
      setMessage(
        profile
          ? "Profil developer diperbarui."
          : "Pengajuan Developer terkirim. Menunggu verifikasi Admin."
      );
      await refreshRoleStatus();
    } catch {
      setMessage("Terjadi gangguan koneksi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
              Yas-Hub Ecosystem
            </p>
            <h1 className="flex items-center gap-2.5 text-3xl font-bold text-[var(--yh-text-primary)]">
              <Code2 className="h-7 w-7 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Developer Portal
            </h1>
            <p className="mt-1 text-sm text-[var(--yh-text-secondary)]">
              Kelola identitas developer, ajukan draf MiniApp, dan ikuti proses tinjauan Admin.
            </p>
          </div>
          <Link
            href="/developer/submissions"
            className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Kelola Pengajuan MiniApp
          </Link>
        </header>

        {!user && (
          <div className="rounded-[var(--yh-radius-card)] border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
            Silakan{" "}
            <Link href="/login?next=/developer" className="font-semibold underline">
              masuk dengan Google
            </Link>{" "}
            untuk mengakses Developer Portal.
          </div>
        )}

        {!schemaReady && (
          <div className="flex items-start gap-2 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 text-sm text-[var(--yh-text-secondary)]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
            <span>
              Skema database developer belum tersedia. Tinjau lalu jalankan{" "}
              <code>supabase/migrations/20261218_008_developer_system.sql</code> di Supabase.
            </span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] lg:col-span-2">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">
                Profil Developer
              </h2>
              {profile && (
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--yh-accent-text)]">
                  {profile.verification_status}
                </span>
              )}
            </div>

            {profile?.review_note && (
              <p className="mb-4 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 p-3 text-xs text-[var(--yh-text-secondary)]">
                Catatan Admin: {profile.review_note}
              </p>
            )}

            {loading ? (
              <p className="text-sm text-[var(--yh-text-secondary)]">Memuat profil...</p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--yh-text-primary)]">
                    Nama Developer / Studio
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--yh-text-primary)]">
                    Handle (opsional)
                  </label>
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="contoh: studio-yas"
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 font-mono text-sm text-[var(--yh-text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--yh-text-primary)]">
                    Bio Singkat
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--yh-text-primary)]">
                    Situs Web (HTTPS, opsional)
                  </label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving || !user}
                  className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-60"
                >
                  {saving
                    ? "Menyimpan..."
                    : profile
                      ? "Simpan Perubahan"
                      : "Ajukan Sebagai Developer"}
                </button>
                {message && (
                  <p role="status" className="text-sm text-[var(--yh-accent-text)]">
                    {message}
                  </p>
                )}
              </form>
            )}
          </div>

          <aside className="space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)]">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--yh-text-primary)]">
              <BookOpen className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
              Alur Publikasi MiniApp
            </h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--yh-text-secondary)]">
              <li>Ajukan akun Developer & tunggu verifikasi Admin.</li>
              <li>Buat pengajuan MiniApp berstatus <strong>Draf</strong>.</li>
              <li>Kirim untuk ditinjau (<strong>Diajukan</strong>).</li>
              <li>Admin meninjau, meminta revisi jika perlu, lalu menyetujui.</li>
              <li>Admin memublikasikan secara eksplisit (tanpa self-approval).</li>
            </ol>
            <p className="border-t border-[var(--yh-border-surface)] pt-3 text-xs text-[var(--yh-text-muted)]">
              Panduan teknis lengkap tersedia di{" "}
              <code>YASHUB_MINIAPP_DEVELOPMENT_GUIDE.md</code>.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
