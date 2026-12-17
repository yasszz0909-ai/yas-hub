import { AuthError } from "@supabase/supabase-js"

export function getAuthErrorMessage(error: unknown): string {
  const err = error as AuthError | Error | null

  if (!err) return "Terjadi kesalahan yang tidak diketahui."

  if (err instanceof AuthError) {
    switch (err.code) {
      case "invalid_credentials":
      case "invalid_email":
      case "invalid_password":
        return "Email atau kata sandi tidak sesuai."
      case "email_not_confirmed":
        return "Email belum diverifikasi. Silakan cek kotak masuk Anda."
      case "user_not_found":
        return "Akun dengan email ini tidak ditemukan."
      case "weak_password":
        return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter."
      case "email_exists":
      case "user_already_exists":
        return "Email ini sudah terdaftar. Silakan masuk ke akun Anda."
      case "over_email_send_rate_limit":
      case "rate_limit":
      case "too_many_requests":
      case "over_request_rate_limit":
        return "Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi."
      case "network_error":
      case "connection_error":
      case "timeout":
        return "Koneksi bermasalah. Periksa internet Anda, lalu coba lagi."
      case "expired_token":
      case "invalid_token":
      case "otp_expired":
        return "Token tidak valid atau sudah kedaluwarsa. Silakan minta kode baru."
      case "access_denied":
        return "Akses ditolak. Silakan coba lagi."
      case "provider_disabled":
        return "Provider ini saat ini tidak tersedia."
      case "provider_email_needs_verification":
        return "Email provider perlu diverifikasi terlebih dahulu."
      case "session_expired":
        return "Sesi telah kedaluwarsa. Silakan masuk kembali."
      case "invalid_api_key":
        return "Konfigurasi server tidak valid. Hubungi administrator."
      case "saml_assertion_no_email":
        return "Respons SAML tidak berisi email. Hubungi administrator."
      case "saml_idp_response_not_found":
        return "Respons SAML tidak ditemukan. Hubungi administrator."
      case "flow_state_not_found":
        return "Alur autentikasi tidak valid atau sudah kedaluwarsa. Silakan coba lagi."
      case "signup_disabled":
        return "Pendaftaran email saat ini tidak diaktifkan. Hubungi administrator."
      case "captcha_required":
        return "Verifikasi keamanan diperlukan. Silakan coba lagi melalui browser."
      case "validation_failed":
        return "Data pendaftaran tidak valid. Periksa kembali isian Anda."
      case "email_rate_limit":
        return "Terlalu banyak percobaan pendaftaran. Tunggu sebentar, lalu coba lagi."
      case "email_not_confirmed":
        return "Email belum diverifikasi. Silakan cek kotak masuk Anda, termasuk folder Spam atau Junk."
      default:
        return "Autentikasi gagal. Silakan coba lagi."
    }
  }

  if (err instanceof Error) {
    const message = err.message.toLowerCase()
    if (/network|fetch|connection|timeout/.test(message)) {
      return "Koneksi bermasalah. Periksa internet Anda, lalu coba lagi."
    }
    if (/invalid login credentials|invalid credentials/.test(message)) {
      return "Email atau kata sandi tidak sesuai."
    }
    if (/already registered|already exists/.test(message)) {
      return "Email ini sudah terdaftar. Silakan masuk ke akun Anda."
    }
    if (/weak password/.test(message)) {
      return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter."
    }
    if (/rate.?limit|too many|429/.test(message)) {
      return "Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi."
    }
    if (/smtp|email.*send|mail.*fail|send.*mail/.test(message)) {
      return "Pengiriman email mengalami kendala. Silakan coba lagi beberapa saat atau hubungi dukungan."
    }
    return "Autentikasi gagal. Silakan coba lagi."
  }

  return "Terjadi kesalahan yang tidak diketahui. Silakan coba lagi."
}

export function getRecoveryErrorMessage(error: unknown): string {
  const err = error as AuthError | Error | null

  if (!err) return "Terjadi kesalahan pada pemulihan kata sandi."

  if (err instanceof AuthError) {
    switch (err.code) {
      case "invalid_token":
      case "expired_token":
        return "Tautan pemulihan tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru."
      case "user_not_found":
        return "Akun dengan email ini tidak ditemukan."
      case "over_email_send_rate_limit":
      case "rate_limit":
      case "too_many_requests":
      case "over_request_rate_limit":
        return "Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi."
      case "network_error":
      case "connection_error":
      case "timeout":
        return "Koneksi bermasalah. Periksa internet Anda, lalu coba lagi."
      case "weak_password":
        return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter."
      case "flow_state_not_found":
        return "Alur pemulihan tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru."
      default:
        return "Pemulihan password gagal. Silakan coba lagi."
    }
  }

  if (err instanceof Error) {
    const message = err.message.toLowerCase()
    if (/network|fetch|connection|timeout/.test(message)) {
      return "Koneksi bermasalah. Periksa internet Anda, lalu coba lagi."
    }
    if (/invalid token|expired token/.test(message)) {
      return "Tautan pemulihan tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru."
    }
    if (/weak password/.test(message)) {
      return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter."
    }
    if (/rate.?limit|too many|429/.test(message)) {
      return "Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi."
    }
    return "Pemulihan password gagal. Silakan coba lagi."
  }

  return "Terjadi kesalahan pada pemulihan kata sandi. Silakan coba lagi."
}

export function getOAuthErrorMessage(error: unknown): string {
  const err = error as AuthError | Error | null

  if (!err) return "Login OAuth gagal."

  if (err instanceof AuthError) {
    switch (err.code) {
      case "provider_disabled":
        return "Provider ini saat ini tidak diaktifkan. Hubungi administrator."
      case "access_denied":
        return "Izin akses ditolak. Silakan coba lagi dan berikan izin yang diperlukan."
      case "provider_email_needs_verification":
        return "Email pada akun provider perlu diverifikasi terlebih dahulu."
      case "network_error":
      case "connection_error":
      case "timeout":
        return "Koneksi bermasalah. Periksa internet Anda, lalu coba lagi."
      case "flow_state_not_found":
        return "Alur OAuth tidak valid atau sudah kedaluwarsa. Silakan coba lagi."
      default:
        return "Login OAuth gagal. Silakan coba lagi."
    }
  }

  if (err instanceof Error) {
    const message = err.message.toLowerCase()
    if (/network|fetch|connection|timeout/.test(message)) {
      return "Koneksi bermasalah. Periksa internet Anda, lalu coba lagi."
    }
    if (/access_denied|permission denied|cancelled/.test(message)) {
      return "Izin akses ditolak atau dibatalkan. Silakan coba lagi."
    }
    if (/provider.*disabled|provider.*not.*enabled/.test(message)) {
      return "Provider ini saat ini tidak tersedia."
    }
    return "Login OAuth gagal. Silakan coba lagi."
  }

  return "Login OAuth gagal. Silakan coba lagi."
}

export function getGenericErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return "Terjadi kesalahan yang tidak diketahui."
}