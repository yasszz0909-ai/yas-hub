import { Metadata } from "next"
import SignupForm from "./SignupForm"

export const metadata: Metadata = {
  title: "Daftar | Yas-Hub",
  description: "Buat akun Yas-Hub baru",
}

export const dynamic = "force-dynamic"

export default function SignupPage() {
  return <SignupForm />
}
