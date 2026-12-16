"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { getAuthErrorMessage } from "@/lib/auth-errors"
import { getSafeRedirectPath } from "@/lib/redirect"
import OAuthButtons from "@/components/auth/OAuthButtons"

interface LoginFormProps {
  redirectTo?: string
}

function getLoginErrorMessage(error: unknown): string {
  return getAuthErrorMessage(error)
}

export default function LoginForm({ redirectTo = "/akun" }: LoginFormProps) {
  const router = useRouter()
  const [supabase] = useState<ReturnType<typeof createClient> | null>(() =>
    isSupabaseConfigured() ? createClient() : null
  )
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const signInInFlight = useRef(false)

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    if (signInInFlight.current) return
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

    if (!password.trim()) {
      setLoading(false)
      setError("Kata sandi wajib diisi.")
      return
    }

    if (!supabase) {
      setLoading(false)
      setError("Supabase client belum tersedia.")
      return
    }

    signInInFlight.current = true
    let signInError: unknown
    try {
      const { error: supabaseError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      signInError = supabaseError
    } catch (caughtError) {
      signInError = caughtError
    } finally {
      signInInFlight.current = false
      setLoading(false)
    }

    if (signInError) {
      setError(getLoginErrorMessage(signInError))
      return
    }

    setSuccess("Login berhasil. Mengarahkan...")
    const safeRedirect = getSafeRedirectPath(redirectTo, window.location.origin)
    router.replace(safeRedirect)
    router.refresh()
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
              Masuk ke akun Anda
            </h1>
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Login ke akun untuk mengakses profil Yas-Hub.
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

          <form onSubmit={handleSignIn} autoComplete="off" className="space-y-5">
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
                autoComplete="username"
                placeholder="nama@contoh.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-4 py-3 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] transition-colors focus:border-[var(--yh-input-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--yh-accent-soft)]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-[var(--yh-text-primary)]"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi Anda"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-3 pl-4 pr-24 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] transition-colors focus:border-[var(--yh-input-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--yh-accent-soft)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-[var(--yh-text-secondary)] transition-colors hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
                >
                  {showPassword ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>
            </div>

            <button
              disabled={loading}
              className="flex w-full items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-6 py-3.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
            >
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <div className="my-6 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--yh-border-surface)]" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-[var(--yh-bg-card)] text-[var(--yh-text-muted)]">
                Atau lanjutkan dengan
              </span>
            </div>
          </div>

          <OAuthButtons redirectTo={redirectTo} />

          <div className="mt-6 space-y-2 text-center text-sm text-[var(--yh-text-secondary)]">
            <p>
              Belum punya akun?{" "}
              <Link
                href="/signup"
                className="font-medium text-[var(--yh-accent-text)] hover:underline"
              >
                Daftar
              </Link>
            </p>
            <p>
              <Link
                href="/lupa-password"
                className="font-medium text-[var(--yh-accent-text)] hover:underline"
              >
                Lupa kata sandi?
              </Link>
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
