import { NextRequest, NextResponse } from "next/server"
import { isSupabaseConfigured } from "@/lib/supabase/client"
import { createClient } from "@/lib/supabase/server"
import { enforceRateLimit } from "@/lib/api-utils"
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit"
import { isSupabaseSchemaMissingError } from "@/lib/api-utils"

export async function GET(request: NextRequest) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT)
  if (rateLimited) return rateLimited

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { data: [], configured: false, schemaReady: false },
      { status: 200 }
    )
  }

  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("anime_source_check")
      .select("source_id, check_type, query, status, response_time_ms, checked_at")
      .order("checked_at", { ascending: false })
      .limit(50)

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          {
            data: [],
            configured: true,
            schemaReady: false,
            message: "Tabel anime_source_check belum tersedia.",
          },
          { status: 200 }
        )
      }
      return NextResponse.json({ error: "Gagal memuat pemantauan sumber" }, { status: 500 })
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
