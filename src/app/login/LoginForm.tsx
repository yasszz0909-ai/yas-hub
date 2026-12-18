"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { getOAuthErrorMessage } from "@/lib/auth-errors"
import { getSafeRedirectPath } from "@/lib/redirect"

interface LoginFormProps {
  redirectTo?: string
  initialError?: string
}

export default function LoginForm({ redirectTo = "/akun", initialError = "" }: LoginFormProps) {
  const [supabase] = useState<ReturnType<typeof createClient> | null>(() =>
    isSupabaseConfigured() ? createClient() : null
  )
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState(initialError)
  const googleInFlight = useRef(false)

  const handleGoogleOAuth = async () => {
    if (googleInFlight.current) return

    setError("")
    setGoogleLoading(true)

    if (!isSupabaseConfigured()) {
      setError("Supabase belum dikonfigurasi.")
      setGoogleLoading(false)
      return
    }

    if (!supabase) {
      setError("Supabase client belum tersedia.")
      setGoogleLoading(false)
      return
    }

    googleInFlight.current = true

    try {
      const safeNext = getSafeRedirectPath(redirectTo, window.location.origin, "/akun")
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
        },
      })

      if (error) {
        setError(getOAuthErrorMessage(error))
      }
    } catch (caughtError) {
      setError(getOAuthErrorMessage(caughtError))
    } finally {
      googleInFlight.current = false
      setGoogleLoading(false)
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
              Masuk ke akun Anda
            </h1>
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Login dengan Google untuk mengakses profil Yas-Hub.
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

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleOAuth}
              disabled={googleLoading}
              className="flex w-full items-center justify-center gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-3 text-sm font-medium text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] hover:border-[var(--yh-accent)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="flex-shrink-0"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{googleLoading ? "Menghubungkan ke Google..." : "Lanjutkan dengan Google"}</span>
            </button>
          </div>

          <div className="mt-6 space-y-2 text-center text-sm text-[var(--yh-text-secondary)]">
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