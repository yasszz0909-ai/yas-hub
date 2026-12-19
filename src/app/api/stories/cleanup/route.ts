import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("queue_expired_stories_cleanup");

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, queued: 0 });
      }
      return NextResponse.json({ error: "Gagal menjadwalkan pembersihan" }, { status: 500 });
    }

    return NextResponse.json({
      schemaReady: true,
      queued: typeof data === "number" ? data : 0,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
