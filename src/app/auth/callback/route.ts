import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"
import { isSupabaseConfigured } from "@/lib/supabase/client"
import { getSafeRedirectPath } from "@/lib/redirect"
import { sendAdminWebhook } from "@/lib/admin-webhooks"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get("code")
  const next = searchParams.get("next")

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_code", request.url))
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?error=supabase_not_configured", request.url))
  }

  const cookieStore = await cookies()
  const pendingCookies: { name: string; value: string; options?: Record<string, unknown> }[] = []

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            pendingCookies.push({ name, value, options })
            cookieStore.set({ name, value, ...options })
          })
        },
      },
    }
  )

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    const errorUrl = new URL("/login", request.url)
    errorUrl.searchParams.set("error", "oauth_callback_failed")
    return NextResponse.redirect(errorUrl)
  }

  const safeNext = getSafeRedirectPath(next, request.nextUrl.origin)
  const redirectUrl = new URL(safeNext, request.nextUrl.origin)

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user?.created_at) {
      const ageMs = Date.now() - new Date(user.created_at).getTime()
      if (ageMs >= 0 && ageMs < 10 * 60 * 1000) {
        await sendAdminWebhook("user.created", {
          userId: user.id,
          provider: user.app_metadata?.provider ?? "google",
        })
      }
    }
  } catch {
    // Kegagalan webhook tidak boleh menggagalkan login.
  }

  const response = NextResponse.redirect(redirectUrl)
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options)
  })

  return response
}