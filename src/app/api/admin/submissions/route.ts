import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";
import { SUBMISSION_STATUSES } from "@/lib/mini-app-lifecycle";

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "";

    let query = supabase
      .from("mini_app_submissions")
      .select("*")
      .order("updated_at", { ascending: false });

    if ((SUBMISSION_STATUSES as readonly string[]).includes(status)) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          data: [],
          schemaReady: false,
          message: "Tabel mini_app_submissions belum tersedia. Jalankan migrasi 20261218_008.",
        });
      }
      return NextResponse.json({ error: "Gagal memuat pengajuan MiniApp" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
