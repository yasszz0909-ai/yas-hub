import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  // Hides conversation from caller's own view without destroying peer's copy
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const { error } = await supabase
      .from("conversation_members")
      .update({ hidden_at: new Date().toISOString() })
      .eq("conversation_id", id)
      .eq("user_id", user.id);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, error: "Skema belum tersedia" }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal menyembunyikan percakapan" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
