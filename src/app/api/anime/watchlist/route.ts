import { NextRequest, NextResponse } from "next/server"
import { isSupabaseConfigured } from "@/lib/supabase/client"
import { createClient } from "@/lib/supabase/server"
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils"
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit"
import { isSupabaseSchemaMissingError } from "@/lib/api-utils"

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { data: [], configured: false, schemaReady: false },
      { status: 200 }
    )
  }

  const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT)
  if (rateLimited) return rateLimited

  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("anime_hub_watchlist")
      .select("id, mal_id, status, current_episode, created_at, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          {
            data: [],
            configured: true,
            schemaReady: false,
            message: "Tabel anime_hub_watchlist belum tersedia.",
          },
          { status: 200 }
        )
      }
      return NextResponse.json({ error: "Gagal memuat watchlist" }, { status: 500 })
    }

    return NextResponse.json({
      data: data ?? [],
      configured: true,
      schemaReady: true,
    })
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    )
  }

  const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT)
  if (rateLimited) return rateLimited

  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 })
    }

    const parsed = await readSafeJsonBody<{
      malId?: unknown
      status?: unknown
    }>(request)
    if (!parsed.ok) return parsed.response

    const malId =
      typeof parsed.data.malId === "number" ? parsed.data.malId : Number(parsed.data.malId)

    if (!malId || malId <= 0) {
      return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 })
    }

    const status =
      typeof parsed.data.status === "string"
        ? parsed.data.status
        : "watching"

    const validStatuses = ["watching", "completed", "dropped", "plan_to_watch"]
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Status tidak valid" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("anime_hub_watchlist")
      .upsert(
        { user_id: user.id, mal_id: malId, status: status, current_episode: 0 },
        { onConflict: "user_id,mal_id" }
      )
      .select("id, mal_id, status, current_episode, created_at, updated_at")
      .single()

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel anime_hub_watchlist belum tersedia." },
          { status: 503 }
        )
      }
      return NextResponse.json({ error: "Gagal menyimpan watchlist" }, { status: 500 })
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 })
  }
}
