import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { getSafeRedirectPath } from "@/lib/redirect"
import { isSupabaseConfigured } from "@/lib/supabase/client"

export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.next()
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname
  const protectedRoutes = [
    "/akun",
    "/admin",
    "/developer",
    "/notifikasi",
    "/stories",
    "/chat",
  ]
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname === route || pathname.startsWith(`${route}/`)
  )

  const redirectWithCookies = (destination: URL) => {
    const redirectResponse = NextResponse.redirect(destination)
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie)
    })
    return redirectResponse
  }

  if (!user && isProtectedRoute) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`)
    return redirectWithCookies(loginUrl)
  }

  if (
    user &&
    (pathname === "/login" || pathname === "/signup" || pathname === "/verifikasi-email")
  ) {
    const nextParam = request.nextUrl.searchParams.get("next")
    const safeNext = getSafeRedirectPath(nextParam, request.nextUrl.origin)
    return redirectWithCookies(new URL(safeNext, request.nextUrl.origin))
  }

  return response
}

export const config = {
  matcher: [
    "/akun/:path*",
    "/admin/:path*",
    "/developer/:path*",
    "/notifikasi/:path*",
    "/stories/:path*",
    "/chat/:path*",
    "/login",
    "/signup",
    "/verifikasi-email",
  ],
}
