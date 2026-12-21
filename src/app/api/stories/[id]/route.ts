import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  let userId: string | null = null;
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) userId = user.id;
    } catch {
      // ignore
    }
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      await sql`DELETE FROM yas_stories WHERE id = ${id}::uuid AND user_id = ${userId}`;
      return NextResponse.json({ success: true });
    }

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const { error } = await supabase
        .from("yas_stories")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      if (error) {
        if (isSupabaseSchemaMissingError(error)) {
          return NextResponse.json({ schemaReady: false, error: "Skema belum tersedia" }, { status: 503 });
        }
        return NextResponse.json({ error: "Gagal menghapus story" }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Database belum dikonfigurasi" }, { status: 503 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}