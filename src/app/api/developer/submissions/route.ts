import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { checkDeveloperStatus } from "@/lib/developer-auth";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import {
  isSafeHttpOrRelativeUrl,
  isValidSemver,
  isValidSlug,
} from "@/lib/mini-app-lifecycle";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, data: [] });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const { data, error } = await supabase
      .from("mini_app_submissions")
      .select("*")
      .eq("developer_user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, data: [] });
      }
      return NextResponse.json({ error: "Gagal memuat pengajuan MiniApp" }, { status: 500 });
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

  const devCheck = await checkDeveloperStatus();
  if (!devCheck.userId) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
  if (!devCheck.schemaReady) {
    return NextResponse.json(
      { schemaReady: false, error: "Tabel developer system belum tersedia." },
      { status: 503 }
    );
  }
  if (!devCheck.isDeveloper) {
    return NextResponse.json(
      { error: "Akun Anda harus diverifikasi sebagai Developer oleh Admin sebelum mengajukan MiniApp." },
      { status: 403 }
    );
  }

  const rateLimited = await enforceRateLimit(
    request,
    USER_MUTATION_RATE_LIMIT,
    devCheck.userId
  );
  if (rateLimited) return rateLimited;

  const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data ?? {};

  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const shortDescription =
    typeof body.shortDescription === "string" ? body.shortDescription.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const version = typeof body.version === "string" ? body.version.trim() : "1.0.0";
  const iconName = typeof body.iconName === "string" ? body.iconName.trim() : "Box";
  const entryUrl = typeof body.entryUrl === "string" ? body.entryUrl.trim() : "";
  const docsUrl = typeof body.docsUrl === "string" ? body.docsUrl.trim() : "";
  const releaseNotes = typeof body.releaseNotes === "string" ? body.releaseNotes.trim() : "";
  const requestedPermissions = Array.isArray(body.requestedPermissions)
    ? body.requestedPermissions
        .filter((p): p is string => typeof p === "string")
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 12)
    : [];

  if (!isValidSlug(slug)) {
    return NextResponse.json(
      { error: "Slug tidak valid (huruf kecil, angka, '-', panjang 3–64 karakter)." },
      { status: 400 }
    );
  }
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ error: "Nama MiniApp harus 2–80 karakter." }, { status: 400 });
  }
  if (shortDescription.length < 10 || shortDescription.length > 200) {
    return NextResponse.json({ error: "Deskripsi singkat harus 10–200 karakter." }, { status: 400 });
  }
  if (description.length < 10 || description.length > 4000) {
    return NextResponse.json({ error: "Deskripsi lengkap harus 10–4000 karakter." }, { status: 400 });
  }
  if (category.length < 2 || category.length > 40) {
    return NextResponse.json({ error: "Kategori harus 2–40 karakter." }, { status: 400 });
  }
  if (!isValidSemver(version)) {
    return NextResponse.json({ error: "Versi harus mengikuti format semver (misal 1.0.0)." }, { status: 400 });
  }
  if (entryUrl && !isSafeHttpOrRelativeUrl(entryUrl, true)) {
    return NextResponse.json({ error: "URL masuk harus path relatif atau HTTPS." }, { status: 400 });
  }
  if (docsUrl && !isSafeHttpOrRelativeUrl(docsUrl, false)) {
    return NextResponse.json({ error: "URL dokumentasi harus HTTPS." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("mini_app_submissions")
      .insert({
        developer_user_id: devCheck.userId,
        slug,
        name,
        short_description: shortDescription,
        description,
        category,
        version,
        icon_name: iconName.slice(0, 40) || "Box",
        entry_url: entryUrl || null,
        docs_url: docsUrl || null,
        release_notes: releaseNotes.slice(0, 2000),
        requested_permissions: requestedPermissions,
        status: "draft",
      })
      .select("*")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, error: "Tabel mini_app_submissions belum tersedia." }, { status: 503 });
      }
      if (error.code === "23505") {
        return NextResponse.json({ error: "Slug dan versi tersebut sudah diajukan." }, { status: 409 });
      }
      return NextResponse.json({ error: "Gagal membuat draf MiniApp." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
