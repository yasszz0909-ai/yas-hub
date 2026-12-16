import { Metadata } from "next"
import { redirect } from "next/navigation"
import OTPForm from "./OTPForm"

export const metadata: Metadata = {
  title: "Verifikasi Email | Yas-Hub",
  description: "Verifikasi alamat email Anda dengan kode OTP",
}

export const dynamic = "force-dynamic"

export default async function VerifikasiEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    email?: string | string[]
    resendUntil?: string | string[]
  }>
}) {
  const params = await searchParams
  const rawResendUntil = Array.isArray(params.resendUntil)
    ? params.resendUntil[0]
    : params.resendUntil
  const parsedResendUntil = rawResendUntil ? Number(rawResendUntil) : NaN
  const validResendUntil = Number.isSafeInteger(parsedResendUntil)
    ? parsedResendUntil
    : undefined

  if (params.email !== undefined) {
    const cleanUrl = validResendUntil
      ? `/verifikasi-email?resendUntil=${validResendUntil}`
      : "/verifikasi-email"
    redirect(cleanUrl)
  }

  return (
    <OTPForm
      initialResendUntil={validResendUntil}
    />
  )
}
