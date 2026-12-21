import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { isSafeHttpOrRelativeUrl } from "@/lib/mini-app-lifecycle";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi", schemaReady: false },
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

    const displayName =
      (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
      (typeof user.user_metadata?.name === "string" && user.user_metadata.name) ||
      user.email?.split("@")[0] ||
      "Pengguna";
    const avatarUrl =
      typeof user.user_metadata?.avatar_url === "string"
        ? user.user_metadata.avatar_url
        : typeof user.user_metadata?.picture === "string"
          ? user.user_metadata.picture
          : null;

    return NextResponse.json({
      data: {
        id: user.id,
        email: user.email ?? null,
        displayName,
        avatarUrl,
        provider: user.app_metadata?.provider ?? "google",
        createdAt: user.created_at,
        lastSignInAt: user.last_sign_in_at ?? null,
      },
    });
  } catch {
    return NextResponse.json({ error: "Gagal memuat profil" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi", schemaReady: false },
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
    // Strictly block any attempt to modify privileged fields via profile update
    for (const forbidden of ["role", "isAdmin", "is_admin", "developerStatus", "verification_status"]) {
      if (forbidden in body) {
        return NextResponse.json(
          { error: "Perubahan hak akses atau peran tidak diizinkan melalui profil." },
          { status: 403 }
        );
      }
    }

    const metadataUpdates: Record<string, string | null> = {};

    if ("displayName" in body) {
      const name = typeof body.displayName === "string" ? body.displayName.trim() : "";
      if (name.length < 2 || name.length > 80) {
        return NextResponse.json(
          { error: "Nama tampilan harus berisi 2–80 karakter." },
          { status: 400 }
        );
      }
      metadataUpdates.full_name = name;
    }

    if ("avatarUrl" in body) {
      const rawUrl = body.avatarUrl;
      if (rawUrl === null || rawUrl === "") {
        metadataUpdates.avatar_url = null;
      } else if (typeof rawUrl === "string" && /^data:image\/[a-zA-Z0-9.+-]+;base64,/i.test(rawUrl)) {
        if (rawUrl.length > 200000) {
          return NextResponse.json(
            { error: "Ukuran avatar terlalu besar (maksimal ~150 KB)." },
            { status: 400 }
          );
        }
        metadataUpdates.avatar_url = rawUrl.trim();
      } else if (typeof rawUrl === "string" && isSafeHttpOrRelativeUrl(rawUrl, false)) {
        if (rawUrl.length > 500) {
          return NextResponse.json(
            { error: "URL avatar terlalu panjang (maksimal 500 karakter)." },
            { status: 400 }
          );
        }
        metadataUpdates.avatar_url = rawUrl.trim();
      } else {
        return NextResponse.json(
          { error: "URL avatar harus menggunakan HTTPS yang valid." },
          { status: 400 }
        );
      }
    }

    if (Object.keys(metadataUpdates).length === 0) {
      return NextResponse.json({ error: "Tidak ada perubahan yang dikirim." }, { status: 400 });
    }

    const { data, error } = await supabase.auth.updateUser({
      data: metadataUpdates,
    });

    if (error || !data.user) {
      return NextResponse.json({ error: "Gagal memperbarui profil." }, { status: 500 });
    }

    return NextResponse.json({
      data: {
        id: data.user.id,
        email: data.user.email ?? null,
        displayName:
          (data.user.user_metadata?.full_name as string | undefined) ??
          data.user.email?.split("@")[0] ??
          "Pengguna",
        avatarUrl: (data.user.user_metadata?.avatar_url as string | undefined) ?? null,
      },
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
