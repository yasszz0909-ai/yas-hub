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
    return NextResponse.json(
      { data: [], configured: false, schemaReady: false },
      { status: 200 }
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

    const { data, error } = await supabase
      .from("favorites")
      .select("id, mini_app_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          {
            data: [],
            configured: true,
            schemaReady: false,
            message: "Tabel favorites belum tersedia. Jalankan supabase/migrations/20261225_018_favorites_table.sql.",
          },
          { status: 200 }
        );
      }
      return NextResponse.json({ error: "Gagal memuat favorit" }, { status: 500 });
    }

    return NextResponse.json({
      data: data ?? [],
      configured: true,
      schemaReady: true,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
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

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<{ miniAppId?: unknown }>(request);
    if (!parsed.ok) return parsed.response;

    const miniAppId =
      typeof parsed.data.miniAppId === "string" ? parsed.data.miniAppId.trim() : "";

    if (!miniAppId || miniAppId.length > 120 || !/^[a-z0-9-]+$/.test(miniAppId)) {
      return NextResponse.json({ error: "miniAppId tidak valid" }, { status: 400 });
    }

    const availableApps = await getDynamicMiniApps();
    const targetApp = availableApps.find(
      (app) =>
        app.id === miniAppId &&
        app.implementationStatus === "implemented" &&
        app.availabilityStatus !== "deprecated" &&
        app.availabilityStatus !== "disabled"
    );

    if (!targetApp) {
      return NextResponse.json(
        { error: "MiniApp tidak ditemukan atau belum tersedia" },
        { status: 404 }
      );
    }

    const { data, error } = await supabase
      .from("favorites")
      .upsert(
        { user_id: user.id, mini_app_id: targetApp.id },
        { onConflict: "user_id,mini_app_id", ignoreDuplicates: false }
      )
      .select("id, mini_app_id, created_at")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel favorites belum tersedia. Jalankan supabase/migrations/20261225_018_favorites_table.sql." },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal menyimpan favorit" }, { status: 500 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
