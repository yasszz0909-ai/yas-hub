"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export async function logout() {
  let signOutError: unknown
  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signOut()
    signOutError = error
  } catch (error) {
    signOutError = error
  }

  if (signOutError) {
    const message =
      typeof signOutError === "object" &&
      signOutError !== null &&
      "message" in signOutError &&
      typeof signOutError.message === "string"
        ? signOutError.message.toLowerCase()
        : ""
    return {
      error: /network|fetch|connection|timeout/.test(message)
        ? "Koneksi bermasalah. Anda belum dapat keluar; periksa internet lalu coba lagi."
        : "Anda belum dapat keluar dari akun. Coba lagi.",
    }
  }

  redirect("/login")
}
