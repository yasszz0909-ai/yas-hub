import { NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { ensureAnimeHubTables } from "@/lib/anime-hub-tables";
import { listMatchFailures } from "@/lib/anime-stream/match-failures";
import { ANIME_SOURCE_CONFIG } from "@/lib/anime-stream/sources-config";

export const dynamic = "force-dynamic";

export interface SourceHealth {
  id: string;
  name: string;
  reports24h: number;
  status: "sehat" | "lambat" | "mati";
}

function classify(count: number): SourceHealth["status"] {
  if (count >= 5) return "mati";
  if (count >= 2) return "lambat";
  return "sehat";
}

export async function GET() {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  let reports: any[] = [];
  let errors: any[] = [];
  let corrections: any[] = [];

  if (isNeonConfigured()) {
    try {
      const sql = getNeonSql();
      await ensureAnimeHubTables(sql);
      reports = await sql`
        SELECT * FROM anime_source_reports
        WHERE created_at > NOW() - INTERVAL '24 hours'
        ORDER BY created_at DESC
        LIMIT 100
      `;
      errors = await sql`
        SELECT * FROM anime_player_errors
        ORDER BY created_at DESC
        LIMIT 50
      `;
      corrections = await sql`
        SELECT * FROM anime_title_corrections
        WHERE status = 'pending'
        ORDER BY created_at DESC
        LIMIT 50
      `;
    } catch {
      // Tabel belum siap; tetap tampilkan data memori.
    }
  }

  const counts = new Map<string, number>();
  for (const report of reports) {
    const key = String(report.provider ?? report.source_label ?? "unknown");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const health: SourceHealth[] = ANIME_SOURCE_CONFIG.map((source) => {
    const count = counts.get(source.id) ?? counts.get(source.name) ?? 0;
    return { id: source.id, name: source.name, reports24h: count, status: classify(count) };
  });

  return NextResponse.json({
    failedMatches: listMatchFailures(),
    reports,
    errors,
    corrections,
    health,
  });
}
