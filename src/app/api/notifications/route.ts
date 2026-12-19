import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const VALID_TYPES = [
  "system",
  "mini_app",
  "security",
  "story",
  "chat",
  "announcement",
] as const;

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, data: [], unreadCount: 0 });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const typeFilter = searchParams.get("type") || "";
    const unreadOnly = searchParams.get("unread") === "true";

    let query = supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if ((VALID_TYPES as readonly string[]).includes(typeFilter)) {
      query = query.eq("type", typeFilter);
    }
    if (unreadOnly) {
      query = query.eq("is_read", false);
    }

    const { data, error } = await query;
    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          schemaReady: false,
          data: [],
          unreadCount: 0,
          message: "Tabel notifications belum tersedia. Jalankan migrasi 20261218_009.",
        });
      }
      return NextResponse.json({ error: "Gagal memuat notifikasi" }, { status: 500 });
    }

    const items = data ?? [];
    const unreadRes = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false);

    return NextResponse.json({
      schemaReady: true,
      data: items,
      unreadCount: unreadRes.count ?? 0,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  // Mark all notifications as read
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, updated: 0 });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, updated: 0 });
      }
      return NextResponse.json({ error: "Gagal memperbarui notifikasi" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, success: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
