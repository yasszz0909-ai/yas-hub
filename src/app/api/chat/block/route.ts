import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<{ blockedUserId?: unknown }>(request);
    if (!parsed.ok) return parsed.response;
    const blockedUserId =
      typeof parsed.data?.blockedUserId === "string" ? parsed.data.blockedUserId.trim() : "";

    if (!UUID_REGEX.test(blockedUserId) || blockedUserId === user.id) {
      return NextResponse.json({ error: "ID pengguna tidak valid." }, { status: 400 });
    }

    const { error } = await supabase.from("user_blocks").upsert(
      { blocker_id: user.id, blocked_id: blockedUserId },
      { onConflict: "blocker_id,blocked_id" }
    );

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, error: "Skema belum tersedia." }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal memblokir pengguna." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, blocked: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<{ blockedUserId?: unknown }>(request);
    if (!parsed.ok) return parsed.response;
    const blockedUserId =
      typeof parsed.data?.blockedUserId === "string" ? parsed.data.blockedUserId.trim() : "";

    if (!UUID_REGEX.test(blockedUserId)) {
      return NextResponse.json({ error: "ID pengguna tidak valid." }, { status: 400 });
    }

    const { error } = await supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", user.id)
      .eq("blocked_id", blockedUserId);

    if (error) {
      return NextResponse.json({ error: "Gagal membuka blokir." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, blocked: false });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
