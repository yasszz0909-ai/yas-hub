import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import {
  DEFAULT_APPEARANCE,
  sanitizeAppearance,
} from "@/lib/appearance/config";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      schemaReady: false,
      data: { appearance: DEFAULT_APPEARANCE, version: 0 },
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          schemaReady: false,
          data: { appearance: DEFAULT_APPEARANCE, version: 0 },
          message:
            "Tabel user_preferences belum tersedia. Tinjau lalu jalankan supabase/migrations/20261218_007_user_preferences_and_layouts.sql.",
        });
      }
      return NextResponse.json({ error: "Gagal memuat preferensi" }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({
        schemaReady: true,
        data: null,
      });
    }

    const appearance = sanitizeAppearance({
      colorMode: data.color_mode,
      uiStyle: data.ui_style,
      accentColor: data.accent_color,
      density: data.density,
      animation: data.animation,
      borderRadius: data.border_radius,
      backgroundStyle: data.background_style,
    });

    return NextResponse.json({
      schemaReady: true,
      data: {
        appearance,
        version: Number(data.version ?? 1),
        updatedAt: data.updated_at,
      },
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { schemaReady: false, error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    );
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(
      request,
      USER_MUTATION_RATE_LIMIT,
      user.id
    );
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;

    const body = parsed.data ?? {};
    const sanitized = sanitizeAppearance(body);
    const baseVersion =
      typeof body.baseVersion === "number" && Number.isInteger(body.baseVersion)
        ? body.baseVersion
        : null;

    const { data: existing, error: fetchError } = await supabase
      .from("user_preferences")
      .select("version")
      .eq("user_id", user.id)
      .maybeSingle();

    if (fetchError) {
      if (isSupabaseSchemaMissingError(fetchError)) {
        return NextResponse.json(
          {
            schemaReady: false,
            error: "Tabel user_preferences belum tersedia di Supabase.",
          },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal memeriksa preferensi" }, { status: 500 });
    }

    if (
      existing &&
      baseVersion !== null &&
      Number(existing.version) !== baseVersion
    ) {
      return NextResponse.json(
        {
          error: "Konflik versi: preferensi di cloud sudah diperbarui dari perangkat lain.",
          serverVersion: Number(existing.version),
        },
        { status: 409 }
      );
    }

    const row = {
      user_id: user.id,
      appearance_version: sanitized.version,
      color_mode: sanitized.colorMode,
      ui_style: sanitized.uiStyle,
      accent_color: sanitized.accentColor,
      density: sanitized.density,
      animation: sanitized.animation,
      border_radius: sanitized.borderRadius,
      background_style: sanitized.backgroundStyle,
    };

    const { data, error } = await supabase
      .from("user_preferences")
      .upsert(row, { onConflict: "user_id" })
      .select("version, updated_at")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { schemaReady: false, error: "Tabel user_preferences belum tersedia." },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal menyimpan preferensi" }, { status: 500 });
    }

    return NextResponse.json({
      schemaReady: true,
      data: {
        appearance: sanitized,
        version: Number(data.version ?? 1),
        updatedAt: data.updated_at,
      },
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
