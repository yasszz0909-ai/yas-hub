import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("developer_profiles")
      .select("*")
      .order("updated_at", { ascending: false });

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          data: [],
          schemaReady: false,
          message: "Tabel developer_profiles belum tersedia. Jalankan migrasi 20261218_008.",
        });
      }
      return NextResponse.json({ error: "Gagal memuat daftar developer" }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
