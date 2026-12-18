import { Metadata } from "next"
import LoginForm from "./LoginForm"
import { getSafeRedirectPath } from "@/lib/redirect"

export const metadata: Metadata = {
  title: "Masuk | Yas-Hub",
  description: "Masuk ke akun Yas-Hub Anda",
}

export const dynamic = "force-dynamic"

const CALLBACK_ERROR_MESSAGES: Record<string, string> = {
  missing_code: "Kode autentikasi tidak ditemukan. Silakan coba masuk kembali.",
  supabase_not_configured: "Layanan autentikasi belum dikonfigurasi.",
  oauth_callback_failed: "Proses masuk dengan Google gagal. Silakan coba lagi.",
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; error?: string | string[] }>
}) {
  const params = await searchParams
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error
  const safeNext = getSafeRedirectPath(rawNext, "http://localhost", "/akun")
  const initialError = rawError ? CALLBACK_ERROR_MESSAGES[rawError] ?? "Login gagal. Silakan coba lagi." : ""
  return <LoginForm redirectTo={safeNext} initialError={initialError} />
}
