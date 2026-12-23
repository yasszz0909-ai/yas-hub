import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, isSupabaseSchemaMissingError, readSafeJsonBody } from "@/lib/api-utils";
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

  const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, userId);
  if (rateLimited) return rateLimited;

  const parsedBody = await readSafeJsonBody<Record<string, unknown>>(request);
  const emoji =
    parsedBody.ok && typeof parsedBody.data?.emoji === "string"
      ? parsedBody.data.emoji
      : "";
  if (!ALLOWED_EMOJIS.includes(emoji)) {
    return NextResponse.json({ error: "Reaksi tidak valid" }, { status: 400 });
  }

  try {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      const rows = await sql`
        UPDATE yas_stories
        SET reactions = COALESCE(reactions, '{}'::jsonb) || jsonb_build_object(${emoji}::text, COALESCE((reactions->>${emoji}::text)::int, 0) + 1)
        WHERE id = ${id}::uuid
        RETURNING reactions
      `;
      const next = (rows[0]?.reactions as Record<string, number> | null) ?? {};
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