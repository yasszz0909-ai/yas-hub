import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { getDynamicMiniApps } from "@/mini-apps/dynamic-registry";

export async function GET() {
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

    const { data, error } = await supabase
      .from("user_miniapp_status")
      .select(
        "id, mini_app_id, installed, enabled, installed_version, last_used_at, installed_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("last_used_at", { ascending: false, nullsFirst: false });

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          data: [],
          configured: true,
          schemaReady: false,
        });
      }
      return NextResponse.json(
        { error: "Gagal memuat status MiniApp" },
        { status: 500 }
      );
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
      enabled?: unknown;
      touchLastUsed?: unknown;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const miniAppId =
      typeof parsed.data.miniAppId === "string"
        ? parsed.data.miniAppId.trim()
        : "";
    if (!miniAppId || miniAppId.length > 120 || !/^[a-z0-9-]+$/.test(miniAppId)) {
      return NextResponse.json({ error: "miniAppId tidak valid" }, { status: 400 });
    }

    const availableApps = await getDynamicMiniApps();
    const targetApp = availableApps.find(
      (app) => app.id === miniAppId && app.implementationStatus === "implemented"
    );

    if (!targetApp) {
      return NextResponse.json(
        { error: "MiniApp tidak ditemukan atau belum diterapkan" },
        { status: 404 }
      );
    }

    const enabled =
      typeof parsed.data.enabled === "boolean" ? parsed.data.enabled : true;
    const touchLastUsed = Boolean(parsed.data.touchLastUsed);

    const payload: Record<string, unknown> = {
      user_id: user.id,
      mini_app_id: targetApp.id,
      installed: true,
      enabled,
      installed_version: targetApp.version,
    };
    if (touchLastUsed) {
      payload.last_used_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("user_miniapp_status")
      .upsert(payload, { onConflict: "user_id,mini_app_id" })
      .select(
        "id, mini_app_id, installed, enabled, installed_version, last_used_at, installed_at, updated_at"
      )
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel user_miniapp_status belum tersedia" },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: "Gagal memasang MiniApp" },
        { status: 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}
