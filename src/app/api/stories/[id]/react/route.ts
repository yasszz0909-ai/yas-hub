import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_EMOJIS = ["❤️", "🔥", "👏", "😂", "😮", "👍"];

export async function POST(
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

  const parsed = await request.json().catch(() => ({}));
  const emoji = typeof parsed?.emoji === "string" ? parsed.emoji : "";
  if (!ALLOWED_EMOJIS.includes(emoji)) {
    return NextResponse.json({ error: "Reaksi tidak valid" }, { status: 400 });
  }

  try {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      const rows = await sql`SELECT reactions FROM yas_stories WHERE id = ${id}::uuid`;
      const current = (rows[0]?.reactions as Record<string, number> | null) ?? {};
      const next = { ...current, [emoji]: (current[emoji] ?? 0) + 1 };
      await sql`UPDATE yas_stories SET reactions = ${JSON.stringify(next)}::jsonb WHERE id = ${id}::uuid`;
      return NextResponse.json({ reactions: next });
    }

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const { data, error } = await supabase.rpc("increment_story_reaction", {
        p_story_id: id,
        p_emoji: emoji,
      });
      if (error) {
        if (isSupabaseSchemaMissingError(error)) {
          return NextResponse.json({ schemaReady: false, error: "Skema belum tersedia" }, { status: 503 });
        }
        return NextResponse.json({ error: error.message || "Gagal mereaksi" }, { status: 500 });
      }
      return NextResponse.json({ reactions: data ?? {} });
    }

    return NextResponse.json({ error: "Database belum dikonfigurasi" }, { status: 503 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}