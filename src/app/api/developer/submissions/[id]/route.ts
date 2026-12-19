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
  isSafeHttpOrRelativeUrl,
  isValidSemver,
  validateSubmissionTransition,
  type SubmissionStatus,
} from "@/lib/mini-app-lifecycle";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const { data, error } = await supabase
      .from("mini_app_submissions")
      .select("*")
      .eq("id", id)
      .eq("developer_user_id", user.id)
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ error: "Skema belum tersedia", schemaReady: false }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal memuat pengajuan" }, { status: 500 });
    }
    if (!data) return NextResponse.json({ error: "Pengajuan tidak ditemukan" }, { status: 404 });

    const { data: reviews } = await supabase
      .from("mini_app_submission_reviews")
      .select("id, previous_status, next_status, notes, created_at")
      .eq("submission_id", id)
      .order("created_at", { ascending: false });

    return NextResponse.json({ schemaReady: true, data, reviews: reviews ?? [] });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const { data: existing, error: fetchError } = await supabase
      .from("mini_app_submissions")
      .select("*")
      .eq("id", id)
      .eq("developer_user_id", user.id)
      .maybeSingle();

    if (fetchError) {
      if (isSupabaseSchemaMissingError(fetchError)) {
        return NextResponse.json({ error: "Skema belum tersedia", schemaReady: false }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal memuat pengajuan" }, { status: 500 });
    }
    if (!existing) return NextResponse.json({ error: "Pengajuan tidak ditemukan" }, { status: 404 });
    if (!["draft", "changes_requested"].includes(existing.status)) {
      return NextResponse.json(
        { error: "Hanya pengajuan berstatus draf atau perlu revisi yang dapat diedit." },
        { status: 409 }
      );
    }

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data ?? {};

    const updates: Record<string, unknown> = {};
    if ("name" in body) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (name.length < 2 || name.length > 80) {
        return NextResponse.json({ error: "Nama harus 2–80 karakter." }, { status: 400 });
      }
      updates.name = name;
    }
    if ("shortDescription" in body) {
      const s = typeof body.shortDescription === "string" ? body.shortDescription.trim() : "";
      if (s.length < 10 || s.length > 200) {
        return NextResponse.json({ error: "Deskripsi singkat harus 10–200 karakter." }, { status: 400 });
      }
      updates.short_description = s;
    }
    if ("description" in body) {
      const d = typeof body.description === "string" ? body.description.trim() : "";
      if (d.length < 10 || d.length > 4000) {
        return NextResponse.json({ error: "Deskripsi lengkap harus 10–4000 karakter." }, { status: 400 });
      }
      updates.description = d;
    }
    if ("category" in body) {
      const c = typeof body.category === "string" ? body.category.trim() : "";
      if (c.length < 2 || c.length > 40) {
        return NextResponse.json({ error: "Kategori tidak valid." }, { status: 400 });
      }
      updates.category = c;
    }
    if ("version" in body) {
      const v = typeof body.version === "string" ? body.version.trim() : "";
      if (!isValidSemver(v)) {
        return NextResponse.json({ error: "Format versi tidak valid." }, { status: 400 });
      }
      updates.version = v;
    }
    if ("entryUrl" in body) {
      const url = typeof body.entryUrl === "string" ? body.entryUrl.trim() : "";
      if (url && !isSafeHttpOrRelativeUrl(url, true)) {
        return NextResponse.json({ error: "URL masuk tidak valid." }, { status: 400 });
      }
      updates.entry_url = url || null;
    }
    if ("docsUrl" in body) {
      const url = typeof body.docsUrl === "string" ? body.docsUrl.trim() : "";
      if (url && !isSafeHttpOrRelativeUrl(url, false)) {
        return NextResponse.json({ error: "URL dokumentasi harus HTTPS." }, { status: 400 });
      }
      updates.docs_url = url || null;
    }
    if ("releaseNotes" in body) {
      updates.release_notes =
        typeof body.releaseNotes === "string" ? body.releaseNotes.trim().slice(0, 2000) : "";
    }
    if ("requestedPermissions" in body && Array.isArray(body.requestedPermissions)) {
      updates.requested_permissions = body.requestedPermissions
        .filter((p): p is string => typeof p === "string")
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 12);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Tidak ada perubahan." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("mini_app_submissions")
      .update(updates)
      .eq("id", id)
      .eq("developer_user_id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: "Gagal memperbarui pengajuan." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  // Submit / resubmit draft for Admin review
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const { data: existing } = await supabase
      .from("mini_app_submissions")
      .select("*")
      .eq("id", id)
      .eq("developer_user_id", user.id)
      .maybeSingle();

    if (!existing) return NextResponse.json({ error: "Pengajuan tidak ditemukan" }, { status: 404 });

    const check = validateSubmissionTransition({
      actorRole: "developer",
      actorUserId: user.id,
      ownerUserId: String(existing.developer_user_id),
      from: existing.status as SubmissionStatus,
      to: "submitted",
    });

    if (!check.allowed) {
      return NextResponse.json({ error: check.reason }, { status: 409 });
    }

    const { data, error } = await supabase
      .from("mini_app_submissions")
      .update({
        status: "submitted",
        submitted_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("developer_user_id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: "Gagal mengirim pengajuan untuk tinjauan." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const { error } = await supabase
      .from("mini_app_submissions")
      .delete()
      .eq("id", id)
      .eq("developer_user_id", user.id)
      .eq("status", "draft");

    if (error) {
      return NextResponse.json({ error: "Hanya draf yang dapat dihapus." }, { status: 409 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
