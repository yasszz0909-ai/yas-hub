import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { isSafeHttpOrRelativeUrl } from "@/lib/mini-app-lifecycle";

const HANDLE_REGEX = /^[a-z0-9][a-z0-9_-]{2,31}$/;

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, data: null });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const { data, error } = await supabase
      .from("developer_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, data: null });
      }
      return NextResponse.json({ error: "Gagal memuat profil developer" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data });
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

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data ?? {};

    const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
    const handle = typeof body.handle === "string" ? body.handle.trim().toLowerCase() : "";
    const bio = typeof body.bio === "string" ? body.bio.trim() : "";
    const websiteUrl = typeof body.websiteUrl === "string" ? body.websiteUrl.trim() : "";

    if (displayName.length < 2 || displayName.length > 80) {
      return NextResponse.json({ error: "Nama developer harus 2–80 karakter." }, { status: 400 });
    }
    if (handle && !HANDLE_REGEX.test(handle)) {
      return NextResponse.json(
        { error: "Handle hanya boleh berisi huruf kecil, angka, '-', '_' (3–32 karakter)." },
        { status: 400 }
      );
    }
    if (bio.length > 500) {
      return NextResponse.json({ error: "Bio maksimal 500 karakter." }, { status: 400 });
    }
    if (websiteUrl && !isSafeHttpOrRelativeUrl(websiteUrl, false)) {
      return NextResponse.json({ error: "URL situs harus menggunakan HTTPS." }, { status: 400 });
    }

    // Never accept verification_status / is_active from user input
    const { data, error } = await supabase
      .from("developer_profiles")
      .insert({
        user_id: user.id,
        display_name: displayName,
        handle: handle || null,
        bio,
        website_url: websiteUrl || null,
        verification_status: "pending",
        is_active: false,
      })
      .select("*")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { schemaReady: false, error: "Tabel developer_profiles belum tersedia." },
          { status: 503 }
        );
      }
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Profil developer sudah ada atau handle sudah dipakai." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: "Gagal mengajukan profil developer." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data }, { status: 201 });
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

    for (const forbidden of ["verificationStatus", "verification_status", "isActive", "is_active", "reviewedBy", "reviewed_by"]) {
      if (forbidden in body) {
        return NextResponse.json(
          { error: "Hanya Admin yang dapat mengubah status verifikasi developer." },
          { status: 403 }
        );
      }
    }

    const updates: Record<string, unknown> = {};
    if ("displayName" in body) {
      const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
      if (displayName.length < 2 || displayName.length > 80) {
        return NextResponse.json({ error: "Nama developer harus 2–80 karakter." }, { status: 400 });
      }
      updates.display_name = displayName;
    }
    if ("handle" in body) {
      const handle = typeof body.handle === "string" ? body.handle.trim().toLowerCase() : "";
      if (handle && !HANDLE_REGEX.test(handle)) {
        return NextResponse.json({ error: "Format handle tidak valid." }, { status: 400 });
      }
      updates.handle = handle || null;
    }
    if ("bio" in body) {
      const bio = typeof body.bio === "string" ? body.bio.trim() : "";
      if (bio.length > 500) {
        return NextResponse.json({ error: "Bio maksimal 500 karakter." }, { status: 400 });
      }
      updates.bio = bio;
    }
    if ("websiteUrl" in body) {
      const websiteUrl = typeof body.websiteUrl === "string" ? body.websiteUrl.trim() : "";
      if (websiteUrl && !isSafeHttpOrRelativeUrl(websiteUrl, false)) {
        return NextResponse.json({ error: "URL situs harus menggunakan HTTPS." }, { status: 400 });
      }
      updates.website_url = websiteUrl || null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Tidak ada perubahan yang dikirim." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("developer_profiles")
      .update(updates)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, error: "Tabel developer_profiles belum tersedia." }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal memperbarui profil developer." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
