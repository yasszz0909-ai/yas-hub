import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { enforceRateLimit } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ configured: false, data: [] });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json({ configured: false, data: [] });
    }

    const { searchParams } = new URL(request.url);
    const rawQ = (searchParams.get("q") || "").trim().slice(0, 60);
    // Strip characters unsafe for ilike pattern
    const safeQ = rawQ.replace(/[%_\\,()]/g, "").trim();

    const admin = createAdminClient();
    let query = admin
      .from("profiles")
      .select("id, full_name, avatar_url")
      .neq("id", user.id)
      .order("updated_at", { ascending: false })
      .limit(20);

    if (safeQ.length > 0) {
      query = query.ilike("full_name", `%${safeQ}%`);
    }

    const { data: rows, error } = await query;
    if (error) {
      return NextResponse.json({ configured: true, data: [] });
    }

    const results = (rows ?? []).map((row) => {
      const id = String(row.id);
      const displayName =
        typeof row.full_name === "string" && row.full_name.trim()
          ? row.full_name.trim()
          : `Pengguna #${id.slice(0, 6)}`;
      const avatarUrl =
        typeof row.avatar_url === "string" && row.avatar_url.trim()
          ? row.avatar_url.trim()
          : null;
      return { id, displayName, avatarUrl };
    });

    return NextResponse.json({ configured: true, data: results });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
