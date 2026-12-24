import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { ensureAnimeHubTables } from "@/lib/anime-hub-tables";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { checkAdminStatus } from "@/lib/admin-auth";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT, USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Kirim koreksi judul alternatif. */
export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
  }
  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Masuk untuk mengirim koreksi." }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

    const suggested = typeof body.suggestedTitle === "string" ? body.suggestedTitle.trim() : "";
    const current = typeof body.currentTitle === "string" ? body.currentTitle.trim() : "";
    const provider = typeof body.provider === "string" ? body.provider.trim().slice(0, 40) : "";
    const animeId = Number(body.animeId);

    if (suggested.length < 2 || suggested.length > 200) {
      return NextResponse.json(
        { error: "Judul alternatif harus 2–200 karakter." },
        { status: 400 }
      );
    }

    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);

    await sql`
      INSERT INTO anime_title_corrections (
        id, user_id, anime_id, provider, current_title, suggested_title, status
      ) VALUES (
        ${crypto.randomUUID()},
        ${user.id},
        ${Number.isFinite(animeId) && animeId > 0 ? Math.trunc(animeId) : null},
        ${provider || null},
        ${current || null},
        ${suggested},
        'pending'
      )
    `;

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan koreksi." }, { status: 500 });
  }
}

/** Daftar koreksi untuk moderasi admin. */
export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  if (!isNeonConfigured()) {
    return NextResponse.json({ data: [] });
  }
  try {
    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    const status = new URL(request.url).searchParams.get("status") || "pending";
    const rows =
      status === "all"
        ? await sql`SELECT * FROM anime_title_corrections ORDER BY created_at DESC LIMIT 100`
        : await sql`SELECT * FROM anime_title_corrections WHERE status = ${status} ORDER BY created_at DESC LIMIT 100`;
    return NextResponse.json({ data: rows });
  } catch {
    return NextResponse.json({ data: [] });
  }
}

/** Setujui atau tolak koreksi. */
export async function PATCH(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  try {
    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const { id, status } = parsed.data;
    if (typeof id !== "string" || (status !== "approved" && status !== "rejected")) {
      return NextResponse.json({ error: "Parameter tidak valid." }, { status: 400 });
    }
    if (!isNeonConfigured()) {
      return NextResponse.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
    }
    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    await sql`
      UPDATE anime_title_corrections
      SET status = ${status}, reviewed_at = NOW()
      WHERE id = ${id}
    `;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui koreksi." }, { status: 500 });
  }
}
