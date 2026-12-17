"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { getAuthErrorMessage } from "@/lib/auth-errors"

export default function ForgotPasswordForm() {
  const router = useRouter()
  const [supabase] = useState<ReturnType<typeof createClient> | null>(() =>
    isSupabaseConfigured() ? createClient() : null
  )
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const submitInFlight = useRef(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitInFlight.current) return
    setLoading(true)
    setError("")
    setSuccess("")

    if (!isSupabaseConfigured()) {
      setLoading(false)
      setError("Supabase belum dikonfigurasi. Silakan atur NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di file .env.local")
      return
    }

    if (!email.trim()) {
      setLoading(false)
      setError("Email wajib diisi.")
      return
    }

    if (!supabase) {
      setLoading(false)
      setError("Supabase client belum tersedia.")
      return
    }

    submitInFlight.current = true
    try {
      const callbackUrl = `${window.location.origin}/reset-password`
      const { error: supabaseError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: callbackUrl,
      })

      if (supabaseError) {
        setError(getAuthErrorMessage(supabaseError))
        return
      }
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
      return
    } finally {
      submitInFlight.current = false
      setLoading(false)
    }

    setSuccess("Jika email terdaftar, tautan pemulihan kata sandi telah dikirim. Silakan cek kotak masuk Anda, termasuk folder Spam atau Junk.")
  }

  return (
    <section className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-10">
          <div className="mb-8 text-center">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
              Yas-Hub
            </p>
            <h1 className="mb-2 text-2xl font-bold text-[var(--yh-text-primary)] sm:text-3xl">
              Lupa Kata Sandi
            </h1>
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Masukkan email akun Anda. Kami akan mengirimkan tautan pemulihan kata sandi.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-[var(--yh-radius-control)] border border-red-200 bg-red-50/80 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              aria-live="polite"
              className="mb-6 rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] p-4 text-sm font-medium text-[var(--yh-accent-text)]"
            >
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-[var(--yh-text-primary)]"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="nama@contoh.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-4 py-3 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] transition-colors focus:border-[var(--yh-input-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--yh-accent-soft)]"
              />
            </div>

            <button
              disabled={loading}
              className="flex w-full items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-6 py-3.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
            >
              {loading ? "Mengirim..." : "Kirim Tautan Pemulihan"}
            </button>
          </form>

          <div className="mt-6 space-y-2 text-center text-sm text-[var(--yh-text-secondary)]">
            <p>
              Ingat kata sandi?{" "}
              <a
                href="/login"
                className="font-medium text-[var(--yh-accent-text)] hover:underline"
              >
                Masuk
              </a>
            </p>
            <p>
              <Link
                href="/"
                className="text-xs text-[var(--yh-text-muted)] transition-colors hover:text-[var(--yh-accent-text)]"
              >
                ← Kembali ke Beranda
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}