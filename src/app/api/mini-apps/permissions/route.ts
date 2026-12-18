import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { KNOWN_PERMISSION_IDS } from "@/mini-apps/constants";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      data: [],
      configured: false,
      schemaReady: false,
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const miniAppId = (searchParams.get("miniAppId") || "").trim();

    let query = supabase
      .from("user_miniapp_permissions")
      .select("id, mini_app_id, permission_id, granted, updated_at")
      .eq("user_id", user.id);

    if (miniAppId) {
      if (!/^[a-z0-9-]+$/.test(miniAppId)) {
        return NextResponse.json({ error: "miniAppId tidak valid" }, { status: 400 });
      }
      query = query.eq("mini_app_id", miniAppId);
    }

    const { data, error } = await query;

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          data: [],
          configured: true,
          schemaReady: false,
        });
      }
      return NextResponse.json({ error: "Gagal memuat izin" }, { status: 500 });
    }

    return NextResponse.json({
      data: data ?? [],
      configured: true,
      schemaReady: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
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
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(
      request,
      USER_MUTATION_RATE_LIMIT,
      user.id
    );
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<{
      miniAppId?: unknown;
      permissionId?: unknown;
      granted?: unknown;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const miniAppId =
      typeof parsed.data.miniAppId === "string"
        ? parsed.data.miniAppId.trim()
        : "";
    const permissionId =
      typeof parsed.data.permissionId === "string"
        ? parsed.data.permissionId.trim()
        : "";
    const granted = parsed.data.granted === true;

    if (!miniAppId || miniAppId.length > 120 || !/^[a-z0-9-]+$/.test(miniAppId)) {
      return NextResponse.json({ error: "miniAppId tidak valid" }, { status: 400 });
    }

    if (!(KNOWN_PERMISSION_IDS as readonly string[]).includes(permissionId)) {
      return NextResponse.json({ error: "permissionId tidak dikenal" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("user_miniapp_permissions")
      .upsert(
        {
          user_id: user.id,
          mini_app_id: miniAppId,
          permission_id: permissionId,
          granted,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,mini_app_id,permission_id" }
      )
      .select("id, mini_app_id, permission_id, granted, updated_at")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel user_miniapp_permissions belum tersedia" },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal menyimpan izin" }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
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
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(
      request,
      USER_MUTATION_RATE_LIMIT,
      user.id
    );
    if (rateLimited) return rateLimited;

    const { searchParams } = new URL(request.url);
    const miniAppId = (searchParams.get("miniAppId") || "").trim();
    const permissionId = (searchParams.get("permissionId") || "").trim();

    if (!miniAppId || !/^[a-z0-9-]+$/.test(miniAppId)) {
      return NextResponse.json({ error: "miniAppId tidak valid" }, { status: 400 });
    }

    let query = supabase
      .from("user_miniapp_permissions")
      .delete()
      .eq("user_id", user.id)
      .eq("mini_app_id", miniAppId);

    if (permissionId) {
      if (!(KNOWN_PERMISSION_IDS as readonly string[]).includes(permissionId)) {
        return NextResponse.json({ error: "permissionId tidak dikenal" }, { status: 400 });
      }
      query = query.eq("permission_id", permissionId);
    }

    const { error } = await query;

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel user_miniapp_permissions belum tersedia" },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal mencabut izin" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}
