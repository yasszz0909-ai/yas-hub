import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const SCOPE_REGEX = /^[a-z0-9:_-]{2,120}$/i;
const VALID_POLICIES = ["local_only", "cloud", "manual"] as const;

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, data: [] });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") || "";

    let query = supabase
      .from("sync_states")
      .select("scope, sync_policy, version, payload, last_synced_at, updated_at")
      .eq("user_id", user.id);

    if (scope) {
      if (!SCOPE_REGEX.test(scope)) {
        return NextResponse.json({ error: "Scope tidak valid" }, { status: 400 });
      }
      query = query.eq("scope", scope);
    }

    const { data, error } = await query;
    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, data: [] });
      }
      return NextResponse.json({ error: "Gagal memuat status sinkronisasi" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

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

    const parsed = await readSafeJsonBody<{
      scope?: unknown;
      baseVersion?: unknown;
      payload?: unknown;
      syncPolicy?: unknown;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const scope = typeof parsed.data?.scope === "string" ? parsed.data.scope.trim() : "";
    if (!SCOPE_REGEX.test(scope)) {
      return NextResponse.json({ error: "Scope sinkronisasi tidak valid" }, { status: 400 });
    }
    const syncPolicy =
      typeof parsed.data?.syncPolicy === "string" &&
      (VALID_POLICIES as readonly string[]).includes(parsed.data.syncPolicy)
        ? parsed.data.syncPolicy
        : "cloud";

    if (
      !parsed.data?.payload ||
      typeof parsed.data.payload !== "object" ||
      Array.isArray(parsed.data.payload)
    ) {
      return NextResponse.json({ error: "Payload sinkronisasi harus berupa objek JSON" }, { status: 400 });
    }

    const baseVersion =
      typeof parsed.data.baseVersion === "number" && Number.isInteger(parsed.data.baseVersion)
        ? parsed.data.baseVersion
        : 0;

    const { data: existing, error: fetchError } = await supabase
      .from("sync_states")
      .select("id, version, payload")
      .eq("user_id", user.id)
      .eq("scope", scope)
      .maybeSingle();

    if (fetchError) {
      if (isSupabaseSchemaMissingError(fetchError)) {
        return NextResponse.json({ schemaReady: false, error: "Tabel sync_states belum tersedia" }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal memeriksa status sinkronisasi" }, { status: 500 });
    }

    if (existing && Number(existing.version) !== baseVersion) {
      await supabase.from("sync_events").insert({
        user_id: user.id,
        scope,
        event_type: "conflict",
        client_version: baseVersion,
        server_version: Number(existing.version),
        detail: "Versi lokal tertinggal dari versi server.",
      });
      return NextResponse.json(
        {
          error: "Konflik versi terdeteksi. Muat data terbaru dari cloud sebelum menyimpan.",
          serverVersion: Number(existing.version),
          serverPayload: existing.payload,
        },
        { status: 409 }
      );
    }

    const nextVersion = existing ? Number(existing.version) + 1 : 1;
    const nowIso = new Date().toISOString();

    const { error: upsertError } = await supabase.from("sync_states").upsert(
      {
        user_id: user.id,
        scope,
        sync_policy: syncPolicy,
        version: nextVersion,
        payload: parsed.data.payload,
        last_synced_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: "user_id,scope" }
    );

    if (upsertError) {
      return NextResponse.json({ error: "Gagal menyimpan sinkronisasi" }, { status: 500 });
    }

    await supabase.from("sync_events").insert({
      user_id: user.id,
      scope,
      event_type: "push",
      client_version: baseVersion,
      server_version: nextVersion,
      detail: "Sinkronisasi berhasil.",
    });

    return NextResponse.json({
      schemaReady: true,
      version: nextVersion,
      lastSyncedAt: nowIso,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
