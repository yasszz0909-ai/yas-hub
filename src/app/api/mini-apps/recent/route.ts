import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, cleared: true });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const { error } = await supabase
      .from("user_miniapp_status")
      .update({ last_used_at: null })
      .eq("user_id", user.id);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, cleared: true });
      }
      return NextResponse.json({ error: "Gagal menghapus riwayat" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, cleared: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
