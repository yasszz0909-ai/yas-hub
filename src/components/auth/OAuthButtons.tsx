"use client"

import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { getOAuthErrorMessage } from "@/lib/auth-errors"

interface OAuthButtonsProps {
  redirectTo?: string
}

export default function OAuthButtons({ redirectTo = "/akun" }: OAuthButtonsProps) {
  const router = useRouter()
  const [supabase] = useState<ReturnType<typeof createClient> | null>(() =>
    isSupabaseConfigured() ? createClient() : null
  )
  const [googleLoading, setGoogleLoading] = useState(false)
  const [spotifyLoading, setSpotifyLoading] = useState(false)
  const [error, setError] = useState("")
  const googleInFlight = useRef(false)
  const spotifyInFlight = useRef(false)

  const handleOAuth = async (provider: "google" | "spotify") => {
    if (provider === "google" && googleInFlight.current) return
    if (provider === "spotify" && spotifyInFlight.current) return

    setError("")
    if (provider === "google") setGoogleLoading(true)
    if (provider === "spotify") setSpotifyLoading(true)

    if (!isSupabaseConfigured()) {
      setError("Supabase belum dikonfigurasi.")
      if (provider === "google") setGoogleLoading(false)
      if (provider === "spotify") setSpotifyLoading(false)
      return
    }

    if (!supabase) {
      setError("Supabase client belum tersedia.")
      if (provider === "google") setGoogleLoading(false)
      if (provider === "spotify") setSpotifyLoading(false)
      return
    }

    if (provider === "google") googleInFlight.current = true
    if (provider === "spotify") spotifyInFlight.current = true

    try {
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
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
      if (provider === "google") {
        googleInFlight.current = false
        setGoogleLoading(false)
      }
      if (provider === "spotify") {
        spotifyInFlight.current = false
        setSpotifyLoading(false)
      }
    }
  }

  return (
    <>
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
          onClick={() => handleOAuth("google")}
          disabled={googleLoading || spotifyLoading}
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

        <button
          type="button"
          onClick={() => handleOAuth("spotify")}
          disabled={spotifyLoading || googleLoading}
          className="flex w-full items-center justify-center gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-4 py-3 text-sm font-medium text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] hover:border-[var(--yh-accent)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="#1DB954"
            aria-hidden="true"
            className="flex-shrink-0"
          >
            <path d="M12 0C5.374 0 0 5.373 0 12c0 6.627 5.373 12 12 12s12-5.373 12-12c0-6.627-5.373-12-12-12zm5.521 17.34c-.672.672-1.757.67-2.447 0l-2.813-2.842c-2.497 1.666-5.521 2.552-8.764 2.552-4.971 0-9-3.962-9-8.903s4.029-8.903 9-8.903c3.244 0 6.27.886 8.768 2.582l2.755-2.787c-2.58-1.72-5.944-2.72-9.524-2.72-6.627 0-12 5.373-12 12s5.373 12 12 12c6.056 0 11.006-4.506 11.886-10.567h-2.365z"/>
          </svg>
          <span>{spotifyLoading ? "Menghubungkan ke Spotify..." : "Lanjutkan dengan Spotify"}</span>
        </button>
      </div>
    </>
  )
}