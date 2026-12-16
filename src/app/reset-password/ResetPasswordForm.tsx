"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { getRecoveryErrorMessage } from "@/lib/auth-errors"

export default function ResetPasswordForm() {
  const router = useRouter()
  const [supabase] = useState<ReturnType<typeof createClient> | null>(() =>
    isSupabaseConfigured() ? createClient() : null
  )
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [sessionValid, setSessionValid] = useState(false)
  const [sessionChecked, setSessionChecked] = useState(false)
  const submitInFlight = useRef(false)

  useEffect(() => {
    const checkSession = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        setError("Layanan pemulihan belum siap. Coba lagi nanti.")
        setSessionChecked(true)
        return
      }

      try {
        const { data: { session }, error } = await supabase.auth.getSession()

        if (error) {
          setError(getRecoveryErrorMessage(error))
          setSessionChecked(true)
          return
        }

        if (!session) {
          setError("Sesi pemulihan tidak valid atau sudah kedaluwarsa. Silakan minta tautan pemulihan baru.")
          setSessionChecked(true)
          return
        }

        setSessionValid(true)
        setSessionChecked(true)
      } catch (caughtError) {
        setError(getRecoveryErrorMessage(caughtError))
        setSessionChecked(true)
      }
    }

    checkSession()
  }, [supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitInFlight.current) return
    if (!sessionValid) return

    setLoading(true)
    setError("")
    setSuccess("")

    if (!password.trim()) {
      setLoading(false)
      setError("Kata sandi baru wajib diisi.")
      return
    }

    if (password.length < 6) {
      setLoading(false)
      setError("Kata sandi minimal 6 karakter.")
      return
    }

    if (password !== confirmPassword) {
      setLoading(false)
      setError("Konfirmasi kata sandi tidak cocok.")
      return
    }

    if (!supabase) {
      setLoading(false)
      setError("Layanan pemulihan belum siap. Coba lagi nanti.")
      return
    }

    submitInFlight.current = true
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      })

      if (updateError) {
        setError(getRecoveryErrorMessage(updateError))
        return
      }
    } catch (caughtError) {
      setError(getRecoveryErrorMessage(caughtError))
      return
    } finally {
      submitInFlight.current = false
      setLoading(false)
    }

    setSuccess("Kata sandi berhasil diperbarui. Mengarahkan ke halaman masuk...")

    setTimeout(() => {
      router.replace("/login")
      router.refresh()
    }, 1500)
  }

  if (!sessionChecked) {
    return (
      <section className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-10">
            <div className="flex flex-col items-center justify-center py-8">
              <div
                aria-hidden="true"
                className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[var(--yh-border-strong)] border-t-[var(--yh-accent)]"
              />
              <p className="text-sm text-[var(--yh-text-secondary)]">
                Memvalidasi sesi pemulihan...
              </p>
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (!sessionValid) {
    return (
      <section className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-10">
            <div className="mb-8 text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
                Yas-Hub
              </p>
              <h1 className="mb-2 text-2xl font-bold text-[var(--yh-text-primary)] sm:text-3xl">
                Atur Ulang Kata Sandi
              </h1>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 rounded-[var(--yh-radius-control)] border border-red-200 bg-red-50/80 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <div className="mt-6 space-y-2 text-center text-sm text-[var(--yh-text-secondary)]">
              <p>
                <a
                  href="/lupa-password"
                  className="font-medium text-[var(--yh-accent-text)] hover:underline"
                >
                  Minta tautan pemulihan baru
                </a>
              </p>
              <p>
                <a
                  href="/login"
                  className="font-medium text-[var(--yh-accent-text)] hover:underline"
                >
                  Kembali ke masuk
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

  return (
    <section className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-10">
          <div className="mb-8 text-center">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
              Yas-Hub
            </p>
            <h1 className="mb-2 text-2xl font-bold text-[var(--yh-text-primary)] sm:text-3xl">
              Atur Ulang Kata Sandi
            </h1>
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Masukkan kata sandi baru untuk akun Anda.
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
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-[var(--yh-text-primary)]"
              >
                Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  placeholder="Minimal 6 karakter"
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

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-2 block text-sm font-medium text-[var(--yh-text-primary)]"
              >
                Konfirmasi Kata Sandi
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Masukkan kembali kata sandi baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-4 py-3 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] transition-colors focus:border-[var(--yh-input-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--yh-accent-soft)]"
              />
            </div>

            <button
              disabled={loading}
              className="flex w-full items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-6 py-3.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
            >
              {loading ? "Memperbarui..." : "Perbarui Kata Sandi"}
            </button>
          </form>

          <div className="mt-6 space-y-2 text-center text-sm text-[var(--yh-text-secondary)]">
            <p>
              <a
                href="/login"
                className="font-medium text-[var(--yh-accent-text)] hover:underline"
              >
                Kembali ke masuk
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