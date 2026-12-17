"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

const EMAIL_STORAGE_KEY = "yas-hub-verification-email"
const RESEND_UNTIL_STORAGE_KEY = "yas-hub-otp-resend-until"
const RESEND_COOLDOWN_SECONDS = 60
const OTP_LENGTH = 8
const OTP_PATTERN = /^[0-9]{8}$/

interface OTPFormProps {
  initialResendUntil?: number
}

export function sanitizeOtp(value: string): string {
  return value.replace(/[^0-9]/g, "").slice(0, OTP_LENGTH)
}

export function getCooldownSeconds(until: number, now = Date.now()): number {
  return Math.max(0, Math.ceil((until - now) / 1000))
}

function getErrorText(error: unknown): string {
  if (error instanceof Error) return error.message.toLowerCase()
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message.toLowerCase()
  }
  return ""
}

function getVerificationErrorMessage(error: unknown): string {
  const message = getErrorText(error)
  if (/network|fetch|connection|timeout/.test(message)) {
    return "Koneksi bermasalah. Periksa internet Anda, lalu coba lagi."
  }
  if (/expired|otp_expired/.test(message)) {
    return "Kode OTP tidak cocok atau sudah kedaluwarsa. Pastikan Anda memasukkan kode terbaru untuk email ini; jika tetap ditolak, kirim ulang kode setelah hitung mundur selesai."
  }
  if (/invalid|token|otp/.test(message)) {
    return "Kode OTP tidak benar atau sudah tidak berlaku. Periksa kode, lalu coba lagi."
  }
  return "Kode OTP belum dapat diverifikasi. Coba lagi atau kirim ulang kode."
}

function getResendErrorMessage(error: unknown): string {
  const message = getErrorText(error)
  if (/network|fetch|connection|timeout/.test(message)) {
    return "Koneksi bermasalah. Kode belum terkirim; periksa internet lalu coba lagi."
  }
  if (/rate.?limit|too many|429/.test(message)) {
    return "Permintaan kode belum dapat diproses. Tunggu sebentar, lalu coba lagi."
  }
  return "Kode verifikasi belum dapat dikirim. Coba lagi beberapa saat lagi."
}

export default function OTPForm({ initialResendUntil }: OTPFormProps) {
  const [supabase] = useState<ReturnType<typeof createClient> | null>(() =>
    isSupabaseConfigured() ? createClient() : null
  )
  const [code, setCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [email, setEmail] = useState("")
  const [emailReady, setEmailReady] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null)
  const [verified, setVerified] = useState(false)
  const router = useRouter()
  const verifyInFlight = useRef(false)
  const resendInFlight = useRef(false)
  const redirectTimer = useRef<number | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      let resolvedEmail = ""
      let storedUntil =
        initialResendUntil &&
        Number.isSafeInteger(initialResendUntil) &&
        initialResendUntil > Date.now()
          ? initialResendUntil
          : null

      for (const storageType of ["sessionStorage", "localStorage"] as const) {
        try {
          const storage = window[storageType]
          if (!resolvedEmail) {
            resolvedEmail =
              storage.getItem(EMAIL_STORAGE_KEY)?.trim() || ""
          }

          const value = storage.getItem(RESEND_UNTIL_STORAGE_KEY)
          const parsed = value ? Number(value) : NaN
          if (
            Number.isSafeInteger(parsed) &&
            parsed > Date.now() &&
            (storedUntil === null || parsed > storedUntil)
          ) {
            storedUntil = parsed
          }
        } catch {
          // Try the next available storage; email can be entered manually if both fail.
        }
      }

      const remaining = storedUntil
        ? getCooldownSeconds(storedUntil)
        : 0
      setEmail(resolvedEmail)
      setEmailReady(true)
      setCooldownUntil(remaining > 0 ? storedUntil : null)
      setResendCooldown(remaining)
    }, 0)

    return () => window.clearTimeout(timer)
  }, [initialResendUntil])

  useEffect(() => {
    if (cooldownUntil === null) return

    const delay = Math.min(
      1000,
      Math.max(1, cooldownUntil - Date.now())
    )
    const timer = window.setTimeout(() => {
      const remaining = getCooldownSeconds(cooldownUntil)
      setResendCooldown(remaining)
      if (remaining === 0) setCooldownUntil(null)
    }, delay)

    return () => window.clearTimeout(timer)
  }, [cooldownUntil, resendCooldown])

  useEffect(() => {
    return () => {
      if (redirectTimer.current !== null) {
        window.clearTimeout(redirectTimer.current)
      }
    }
  }, [])

  const maskEmail = (value: string): string => {
    const [local, domain] = value.split("@")
    if (!local || !domain) return value
    const masked =
      local.charAt(0) + "*".repeat(Math.max(0, local.length - 2)) + local.slice(-1)
    return `${masked}@${domain}`
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (verifyInFlight.current) return
    setError("")
    setSuccess("")

    if (!emailReady || !email.trim()) {
      setError("Email verifikasi tidak ditemukan. Kembali ke pendaftaran untuk mencoba lagi.")
      return
    }
    if (!OTP_PATTERN.test(code)) {
      setError(`Masukkan kode OTP yang terdiri dari ${OTP_LENGTH} angka.`)
      return
    }
    if (!isSupabaseConfigured() || !supabase) {
      setError("Layanan verifikasi belum siap. Coba lagi nanti.")
      return
    }

    verifyInFlight.current = true
    setLoading(true)
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code,
        type: "email",
      })

      if (verifyError) {
        setError(getVerificationErrorMessage(verifyError))
        return
      }

      setVerified(true)
      setSuccess("Email berhasil diverifikasi. Mengarahkan ke akun...")
      for (const storageType of ["sessionStorage", "localStorage"] as const) {
        try {
          window[storageType].removeItem(EMAIL_STORAGE_KEY)
          window[storageType].removeItem(RESEND_UNTIL_STORAGE_KEY)
        } catch {
          // Storage cleanup is best-effort after successful verification.
        }
      }

      redirectTimer.current = window.setTimeout(() => {
        router.replace("/akun")
        router.refresh()
      }, 1500)
    } catch (verifyError) {
      setError(getVerificationErrorMessage(verifyError))
    } finally {
      verifyInFlight.current = false
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (
      resendInFlight.current ||
      resending ||
      resendCooldown > 0 ||
      (cooldownUntil !== null && cooldownUntil > Date.now())
    ) {
      return
    }
    setError("")
    setSuccess("")

    if (!emailReady || !email.trim()) {
      setError("Email verifikasi tidak ditemukan. Kembali ke pendaftaran untuk mencoba lagi.")
      return
    }
    if (!isSupabaseConfigured() || !supabase) {
      setError("Layanan verifikasi belum siap. Coba lagi nanti.")
      return
    }

    resendInFlight.current = true
    setResending(true)
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      })

      if (resendError) {
        setError(getResendErrorMessage(resendError))
        return
      }

      const nextCooldownUntil =
        Date.now() + RESEND_COOLDOWN_SECONDS * 1000
      setSuccess("Permintaan pengiriman ulang kode telah diterima. Silakan periksa email Anda, termasuk folder Spam atau Junk.")
      setCode("")
      setCooldownUntil(nextCooldownUntil)
      setResendCooldown(RESEND_COOLDOWN_SECONDS)

      let storedCooldown = false
      try {
        window.localStorage.setItem(
          RESEND_UNTIL_STORAGE_KEY,
          String(nextCooldownUntil)
        )
        storedCooldown = true
      } catch {
        try {
          window.sessionStorage.setItem(
            RESEND_UNTIL_STORAGE_KEY,
            String(nextCooldownUntil)
          )
          storedCooldown = true
        } catch {
          // Keep the non-sensitive cooldown timestamp in the URL if storage is blocked.
        }
      }

      if (!storedCooldown) {
        const params = new URLSearchParams({
          resendUntil: String(nextCooldownUntil),
        })
        router.replace(`/verifikasi-email?${params.toString()}`, {
          scroll: false,
        })
      }
    } catch (resendError) {
      setError(getResendErrorMessage(resendError))
    } finally {
      resendInFlight.current = false
      setResending(false)
    }
  }

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCode(sanitizeOtp(e.target.value))
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextEmail = e.target.value
    setEmail(nextEmail)

    try {
      window.sessionStorage.setItem(EMAIL_STORAGE_KEY, nextEmail)
    } catch {
      // The current form state still allows OTP verification without storage.
    }
  }

  return (
    <section className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <header className="mb-8 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
            Yas-Hub
          </p>
          <h1 className="text-3xl font-bold text-[var(--yh-text-primary)] sm:text-4xl">
            Verifikasi Email
          </h1>
              <p className="mt-2 text-sm text-[var(--yh-text-secondary)]">
                Masukkan kode verifikasi yang dikirim ke email Anda. Periksa juga folder Spam atau Junk.
              </p>
        </header>

        {verified ? (
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-8 text-center shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]" role="status" aria-live="polite">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
              <span className="text-3xl" aria-hidden="true">✓</span>
            </div>
            <h2 className="text-xl font-bold text-[var(--yh-text-primary)]">
              Berhasil diverifikasi
            </h2>
            <p className="mt-2 text-sm text-[var(--yh-text-secondary)]">
              {success}
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div
                className="mb-6 rounded-[var(--yh-radius-control)] border border-red-200 bg-red-50/80 p-4 dark:border-red-900/50 dark:bg-red-900/20"
                role="alert"
              >
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            {success && (
              <div
                className="mb-6 rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] p-4"
                role="status"
                aria-live="polite"
              >
                <p className="text-sm font-medium text-[var(--yh-accent-text)]">
                  {success}
                </p>
              </div>
            )}

            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-8">
              <div className="mb-6">
                <label
                  htmlFor="otp-code"
                  className="mb-2 block text-sm font-medium text-[var(--yh-text-primary)]"
                >
                  Kode Verifikasi
                </label>
                <p className="mb-3 text-xs text-[var(--yh-text-secondary)]">
                  {!emailReady
                    ? "Memuat email tujuan..."
                    : email
                      ? <>Kode dikirim ke <span className="font-mono text-[var(--yh-text-primary)]">{maskEmail(email)}</span></>
                      : "Masukkan email yang digunakan saat pendaftaran."}
                </p>
                {emailReady && !email && (
                  <div className="mb-4">
                    <label
                      htmlFor="verification-email"
                      className="mb-2 block text-sm font-medium text-[var(--yh-text-primary)]"
                    >
                      Email pendaftaran
                    </label>
                    <input
                      id="verification-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={handleEmailChange}
                      className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-4 py-3 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-input-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--yh-accent-soft)]"
                    />
                  </div>
                )}
                <form onSubmit={handleVerify} noValidate>
                  <input
                    id="otp-code"
                    type="text"
                    maxLength={OTP_LENGTH}
                    value={code}
                    onChange={handleCodeChange}
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{8}"
                    aria-label="Kode OTP delapan digit"
                    placeholder="00000000"
                    className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-3 text-center font-mono text-xl text-[var(--yh-text-primary)] transition-colors focus:border-[var(--yh-input-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--yh-accent-soft)]"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={
                      loading ||
                      !emailReady ||
                      !email ||
                      !OTP_PATTERN.test(code)
                    }
                    className="mt-4 flex w-full items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] py-3 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? "Memverifikasi..." : "Verifikasi"}
                  </button>
                </form>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={
                    !emailReady ||
                    !email ||
                    resending ||
                    resendCooldown > 0
                  }
                  className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-transparent py-2.5 text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resending
                    ? "Mengirim ulang..."
                    : !emailReady
                      ? "Memuat email..."
                      : resendCooldown > 0
                        ? `Kirim Ulang Kode dalam ${resendCooldown} detik`
                        : "Kirim Ulang Kode"}
                </button>
              </div>
            </div>

            <div className="mt-8 text-center">
              <p className="text-sm text-[var(--yh-text-secondary)]">
                Sudah memiliki kode verifikasi?{" "}
                <Link
                  href="/login"
                  className="font-medium text-[var(--yh-accent-text)] hover:underline"
                >
                  Masuk di sini
                </Link>
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
