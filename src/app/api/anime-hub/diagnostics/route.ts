import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { checkAdminStatus } from "@/lib/admin-auth";
import { getRateLimitBackendName } from "@/lib/rate-limit";
import { listSourceHealth } from "@/lib/anime-stream/source-health";
import { listMatchFailures } from "@/lib/anime-stream/match-failures";
import { getLastSourceCheck, getSourceCheckHistory } from "@/lib/anime-stream/source-checks";

export const dynamic = "force-dynamic";

const USER_TABLES = ["anime_hub_watchlist", "anime_hub_favorites", "anime_hub_history"] as const;

function hostOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/**
 * Diagnostik AnimeHub khusus admin.
 * Menampilkan project Supabase aktif, status tabel data pengguna, catatan
 * migrasi, galat 24 jam, dan kondisi sumber streaming.
 */
export async function GET() {
  const admin = await checkAdminStatus();
  if (!admin.isAdmin) {
    return NextResponse.json({ error: "Khusus admin." }, { status: 403 });
  }

  const configured = isSupabaseConfigured();
  const projectHost = hostOf(process.env.NEXT_PUBLIC_SUPABASE_URL);

  const tables: Array<{ name: string; exists: boolean; rows: number | null; code: string | null }> = [];
  const migrations: Array<{ version: string; applied_at: string | null }> = [];
  let errors24h: { count: number | null; code: string | null } = { count: null, code: null };

  if (configured) {
    try {
      const supabase = await createClient();

      for (const table of USER_TABLES) {
        const { count, error } = await supabase
          .from(table)
          .select("user_id", { count: "exact", head: true });
        tables.push({
          name: table,
          exists: !error,
          rows: typeof count === "number" ? count : null,
          code: error ? (error as { code?: string }).code ?? "error" : null,
        });
      }

      const migrationsRes = await supabase
        .from("schema_migrations")
        .select("version, applied_at")
        .order("version", { ascending: true });
      if (!migrationsRes.error && Array.isArray(migrationsRes.data)) {
        migrations.push(...migrationsRes.data);
      }

      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const errorsRes = await supabase
        .from("app_error_logs")
        .select("id", { count: "exact", head: true })
        .gte("created_at", since);
      if (errorsRes.error) {
        errors24h = { count: null, code: (errorsRes.error as { code?: string }).code ?? "error" };
      } else {
        errors24h = { count: errorsRes.count ?? 0, code: null };
      }
    } catch (error) {
      console.error("AnimeHub diagnostics failed:", error);
    }
  }

  const sourceCheckHistory = await getSourceCheckHistory(48);

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      supabase: {
        configured,
        projectHost,
        serviceRoleConfigured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      },
      rateLimitBackend: getRateLimitBackendName(),
      tables,
      migrations,
      errors24h,
      streamSources: listSourceHealth(),
      lastSourceCheck: await getLastSourceCheck(),
      sourceCheckHistory,
      matchFailures: listMatchFailures().slice(0, 20),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
