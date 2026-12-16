import { Metadata } from "next"
import { redirect } from "next/navigation"
import ResetPasswordForm from "./ResetPasswordForm"

export const metadata: Metadata = {
  title: "Atur Ulang Kata Sandi | Yas-Hub",
  description: "Masukkan kata sandi baru untuk akun Yas-Hub Anda",
}

export const dynamic = "force-dynamic"

export default async function ResetPasswordPage() {
  return <ResetPasswordForm />
}