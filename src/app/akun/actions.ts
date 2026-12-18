"use server"

import { createClient } from "@/lib/supabase/server"
import { isSupabaseConfigured } from "@/lib/supabase/client"
import { redirect } from "next/navigation"

export async function logout() {
  if (!isSupabaseConfigured()) {
    return {
      error: "Layanan akun belum siap. Coba lagi nanti.",
    }
  }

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
