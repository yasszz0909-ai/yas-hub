import { createClient } from "@/lib/supabase/server"
import { isSupabaseConfigured } from "@/lib/supabase/client"
import { redirect } from "next/navigation"
import Link from "next/link"
import { AccountLogoutButton } from "@/app/providers"

function AboutYasHub() {
  return (
    <section
      aria-labelledby="about-yas-hub"
      className="mt-8 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-8"
    >
      <h2
        id="about-yas-hub"
        className="mb-3 text-xl font-bold text-[var(--yh-text-primary)]"
      >
        Tentang Yas-Hub
      </h2>
      <p className="text-[var(--yh-text-secondary)]">
        Yas-Hub adalah hub untuk menemukan dan mengakses berbagai MiniApp
        melalui satu antarmuka.
      </p>
      <p className="mt-4 font-medium text-[var(--yh-accent-text)]">
        Satu Hub, Banyak Dunia.
      </p>
    </section>
  )
}

export default async function AkunPage() {
  if (!isSupabaseConfigured()) {
    return (
      <section className="min-h-screen pb-24 pt-10 md:pb-32 md:pt-12">
        <div className="container max-w-4xl">
          <div className="mb-8">
            <h1 className="mb-2 text-3xl font-bold text-[var(--yh-text-primary)] sm:text-4xl">
              Akun Anda
            </h1>
            <p className="text-[var(--yh-text-secondary)]">
              Konfigurasi Supabase belum tersedia. Silakan atur
              NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di
              file .env.local
            </p>
          </div>
          <AboutYasHub />
          <div className="mt-10">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-medium text-[var(--yh-accent-text)] transition-colors hover:underline"
            >
              <span aria-hidden="true">←</span>
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect("/login")
  }

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="mb-2 text-3xl font-bold text-[var(--yh-text-primary)] sm:text-4xl">
            Akun Anda
          </h1>
          <p className="text-[var(--yh-text-secondary)]">
            Kelola profil dan informasi akun Yas-Hub Anda.
          </p>
        </header>

        <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-8">
          <div className="mb-8 flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-lg font-bold text-[var(--yh-accent-text)]">
              {user.email?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <h2 className="mb-1 truncate text-xl font-bold text-[var(--yh-text-primary)]">
                {user.user_metadata?.full_name || "Pengguna"}
              </h2>
              <p className="truncate text-[var(--yh-text-secondary)]">
                {user.email}
              </p>
            </div>
          </div>

          <div className="border-t border-[var(--yh-border-surface)] pt-6">
            <h3 className="mb-4 text-lg font-bold text-[var(--yh-text-primary)]">
              Informasi Akun
            </h3>
            <dl className="space-y-3 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[var(--yh-text-secondary)]">ID Pengguna</dt>
                <dd className="font-mono text-[var(--yh-text-primary)]">{user.id}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[var(--yh-text-secondary)]">Email Terverifikasi</dt>
                <dd className="font-medium text-[var(--yh-text-primary)]">
                  {user.email_confirmed_at ? "Ya" : "Belum"}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[var(--yh-text-secondary)]">Dibuat pada</dt>
                <dd className="font-mono text-[var(--yh-text-primary)]">
                  {new Date(user.created_at).toLocaleDateString("id-ID")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-8 border-t border-[var(--yh-border-surface)] pt-6">
            <AccountLogoutButton className="inline-flex items-center rounded-[var(--yh-radius-control)] px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 hover:text-red-700 dark:text-red-300 dark:hover:text-red-200" />
          </div>
        </div>
        <AboutYasHub />
      </div>
    </section>
  )
}
