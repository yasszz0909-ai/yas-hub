import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_EMOJIS = ["❤️", "🔥", "👏", "😂", "😮", "👍"];

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

    const parsed = await request.json().catch(() => ({}));
    const emoji = typeof parsed?.emoji === "string" ? parsed.emoji : "";
    if (!ALLOWED_EMOJIS.includes(emoji)) {
      return NextResponse.json({ error: "Reaksi tidak valid" }, { status: 400 });
    }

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
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
