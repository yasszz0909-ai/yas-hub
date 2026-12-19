import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const DEFAULT_PREFS = {
  system_enabled: true,
  mini_app_enabled: true,
  security_enabled: true,
  story_enabled: true,
  chat_enabled: true,
  announcement_enabled: true,
};

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, data: DEFAULT_PREFS });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const { data, error } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, data: DEFAULT_PREFS });
      }
      return NextResponse.json({ error: "Gagal memuat preferensi notifikasi" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data: data ?? DEFAULT_PREFS });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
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

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data ?? {};

    const row = {
      user_id: user.id,
      system_enabled: body.system_enabled !== false,
      mini_app_enabled: body.mini_app_enabled !== false,
      security_enabled: body.security_enabled !== false,
      story_enabled: body.story_enabled !== false,
      chat_enabled: body.chat_enabled !== false,
      announcement_enabled: body.announcement_enabled !== false,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("notification_preferences")
      .upsert(row, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, error: "Skema belum tersedia" }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal menyimpan preferensi" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
