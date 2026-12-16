"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { getAuthErrorMessage } from "@/lib/auth-errors"
import OAuthButtons from "@/components/auth/OAuthButtons"

const EMAIL_STORAGE_KEY = "yas-hub-verification-email"
const RESEND_UNTIL_STORAGE_KEY = "yas-hub-otp-resend-until"
const RESEND_COOLDOWN_SECONDS = 60

function getSignupErrorMessage(message: string): string {
  return getAuthErrorMessage(message)
}

export default function SignupForm() {
  const router = useRouter()
  const [supabase] = useState<ReturnType<typeof createClient> | null>(() =>
    isSupabaseConfigured() ? createClient() : null
  )
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [agreedTerms, setAgreedTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const signupInFlight = useRef(false)

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (signupInFlight.current) return
    setError("")
    setSuccess("")

    if (!isSupabaseConfigured()) {
      setError("Layanan pendaftaran belum siap. Coba lagi nanti.")
      return
    }

    if (!name.trim()) {
      setError("Nama lengkap wajib diisi.")
      return
    }

    if (!email.trim()) {
      setError("Email wajib diisi.")
      return
    }

    if (!password.trim()) {
      setError("Kata sandi wajib diisi.")
      return
    }

    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.")
      return
    }

    if (!agreedTerms) {
      setError("Centang persetujuan ketentuan penggunaan untuk melanjutkan.")
      return
    }

    if (!supabase) {
      setError("Layanan pendaftaran belum siap. Coba lagi nanti.")
      return
    }

    signupInFlight.current = true
    setLoading(true)
    try {
      const { error: supabaseError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
        },
      })

      if (supabaseError) {
        setError(getAuthErrorMessage(supabaseError))
        return
      }

      const resendUntil = Date.now() + RESEND_COOLDOWN_SECONDS * 1000
      let emailStored = false
      try {
        window.sessionStorage.setItem(EMAIL_STORAGE_KEY, email)
        emailStored = true
      } catch {
        // The verification page lets the user re-enter the email if session storage is blocked.
      }

      let cooldownStored = false
      try {
        window.localStorage.setItem(
          RESEND_UNTIL_STORAGE_KEY,
          String(resendUntil)
        )
        cooldownStored = true
      } catch {
        try {
          window.sessionStorage.setItem(
            RESEND_UNTIL_STORAGE_KEY,
            String(resendUntil)
          )
          cooldownStored = true
        } catch {
          // Keep the non-sensitive cooldown timestamp in the URL as a fallback.
        }
      }

      const verificationUrl =
        emailStored && cooldownStored
          ? "/verifikasi-email"
          : `/verifikasi-email?${new URLSearchParams({ resendUntil: String(resendUntil) })}`
      await router.push(verificationUrl)
    } catch (signupError) {
      const message =
        signupError instanceof Error ? signupError.message.toLowerCase() : ""
      setError(
        /network|fetch|connection|timeout/.test(message)
          ? "Koneksi bermasalah. Pendaftaran belum selesai; periksa internet lalu coba lagi."
          : "Pendaftaran belum berhasil. Coba lagi beberapa saat lagi."
      )
    } finally {
      signupInFlight.current = false
      setLoading(false)
    }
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
              Buat akun Anda
            </h1>
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Gratis Rp0 — akses fitur akun Yas-Hub.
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

          <form onSubmit={handleSignUp} autoComplete="off" className="space-y-5">
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium text-[var(--yh-text-primary)]"
              >
                Nama Lengkap
              </label>
              <input
                id="name"
                type="text"
                name="name"
                placeholder="Masukkan nama lengkap Anda"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-4 py-3 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] transition-colors focus:border-[var(--yh-input-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--yh-accent-soft)]"
              />
            </div>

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

            <label
              htmlFor="agree-terms"
              className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[var(--yh-text-secondary)] select-none"
            >
              <input
                type="checkbox"
                id="agree-terms"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
              />
              <span>
                Saya menyetujui penggunaan akun Yas-Hub sesuai ketentuan layanan
                dan privasi pemrosesan data lokal.
              </span>
            </label>

            <button
              disabled={loading}
              className="flex w-full items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-6 py-3.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
            >
              {loading ? "Mendaftarkan..." : "Daftar"}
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

          <OAuthButtons redirectTo="/akun" />

          <div className="mt-6 space-y-2 text-center text-sm text-[var(--yh-text-secondary)]">
            <p>
              Sudah punya akun?{" "}
              <Link
                href="/login"
                className="font-medium text-[var(--yh-accent-text)] hover:underline"
              >
                Masuk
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
