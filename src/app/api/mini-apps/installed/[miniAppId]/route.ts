import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ miniAppId: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    );
  }

  try {
    const { miniAppId } = await context.params;
    const cleanId = (miniAppId || "").trim();
    if (!cleanId || cleanId.length > 120 || !/^[a-z0-9-]+$/.test(cleanId)) {
      return NextResponse.json({ error: "miniAppId tidak valid" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(
      request,
      USER_MUTATION_RATE_LIMIT,
      user.id
    );
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<{
      enabled?: unknown;
      installed?: unknown;
      installedVersion?: unknown;
      touchLastUsed?: unknown;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const updates: Record<string, unknown> = {};
    if (typeof parsed.data.enabled === "boolean") {
      updates.enabled = parsed.data.enabled;
    }
    if (typeof parsed.data.installed === "boolean") {
      updates.installed = parsed.data.installed;
    }
    if (
      typeof parsed.data.installedVersion === "string" &&
      parsed.data.installedVersion.length <= 40
    ) {
      updates.installed_version = parsed.data.installedVersion;
    }
    if (parsed.data.touchLastUsed === true) {
      updates.last_used_at = new Date().toISOString();
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Tidak ada perubahan" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("user_miniapp_status")
      .update(updates)
      .eq("user_id", user.id)
      .eq("mini_app_id", cleanId)
      .select(
        "id, mini_app_id, installed, enabled, installed_version, last_used_at, installed_at, updated_at"
      )
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel user_miniapp_status belum tersedia" },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: "Gagal memperbarui status MiniApp" },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "MiniApp belum terpasang" },
        { status: 404 }
      );
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ miniAppId: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    );
  }

  try {
    const { miniAppId } = await context.params;
    const cleanId = (miniAppId || "").trim();
    if (!cleanId || cleanId.length > 120 || !/^[a-z0-9-]+$/.test(cleanId)) {
      return NextResponse.json({ error: "miniAppId tidak valid" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(
      request,
      USER_MUTATION_RATE_LIMIT,
      user.id
    );
    if (rateLimited) return rateLimited;

    const { error } = await supabase
      .from("user_miniapp_status")
      .delete()
      .eq("user_id", user.id)
      .eq("mini_app_id", cleanId);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel user_miniapp_status belum tersedia" },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: "Gagal menghapus instalasi MiniApp" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}
