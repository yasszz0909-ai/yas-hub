import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const VALID_PRESETS = ["default", "compact", "creator"] as const;

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, data: { preset: "default", version: 0 } });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("dashboard_layouts")
      .select("preset, widgets, version, updated_at")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, data: { preset: "default", version: 0 } });
      }
      return NextResponse.json({ error: "Gagal memuat tata letak" }, { status: 500 });
    }

    return NextResponse.json({
      schemaReady: true,
      data: data ?? { preset: "default", widgets: {}, version: 0 },
    });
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
    if (!user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<{ preset?: unknown; widgets?: unknown }>(request);
    if (!parsed.ok) return parsed.response;

    const preset = typeof parsed.data?.preset === "string" ? parsed.data.preset : "";
    if (!(VALID_PRESETS as readonly string[]).includes(preset)) {
      return NextResponse.json({ error: "Preset dashboard tidak valid" }, { status: 400 });
    }

    const widgets =
      parsed.data?.widgets &&
      typeof parsed.data.widgets === "object" &&
      !Array.isArray(parsed.data.widgets)
        ? parsed.data.widgets
        : {};

    const { data, error } = await supabase
      .from("dashboard_layouts")
      .upsert(
        { user_id: user.id, preset, widgets },
        { onConflict: "user_id" }
      )
      .select("preset, widgets, version, updated_at")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { schemaReady: false, error: "Tabel dashboard_layouts belum tersedia." },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal menyimpan tata letak" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
