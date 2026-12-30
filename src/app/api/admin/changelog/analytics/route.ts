import { NextRequest, NextResponse } from "next/server";

import { checkAdminStatus } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/api-utils";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

interface VersionRow {
  version: string;
  release_date: string | null;
  is_major: boolean | null;
}

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "Database tidak dikonfigurasi" }, { status: 503 });
  }

  try {
    const sql = getNeonSql();

    await sql`
      CREATE TABLE IF NOT EXISTS changelog_views (
        id BIGSERIAL PRIMARY KEY,
        version TEXT NOT NULL,
        user_id TEXT,
        viewed_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS changelog_seen (
        user_id TEXT NOT NULL,
        version TEXT NOT NULL,
        seen_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, version)
      )
    `;

    const versions = (await sql`
      SELECT version, release_date, is_major
      FROM changelog_versions
      ORDER BY release_date DESC NULLS LAST, created_at DESC
      LIMIT 100
    `) as VersionRow[];

    const viewRows = (await sql`
      SELECT version, COUNT(*)::int AS views,
             COUNT(DISTINCT user_id)::int AS viewers
      FROM changelog_views
      GROUP BY version
    `) as Array<{ version: string; views: number; viewers: number }>;

    const seenRows = (await sql`
      SELECT version, COUNT(*)::int AS readers
      FROM changelog_seen
      GROUP BY version
    `) as Array<{ version: string; readers: number }>;

    const viewMap = new Map(viewRows.map((row) => [row.version, row]));
    const seenMap = new Map(seenRows.map((row) => [row.version, Number(row.readers)]));

    const items = versions.map((row) => {
      const counts = viewMap.get(row.version);
      const views = Number(counts?.views ?? 0);
      const viewers = Number(counts?.viewers ?? 0);
      const readers = seenMap.get(row.version) ?? 0;
      return {
        version: row.version,
        releaseDate: row.release_date,
        isMajor: Boolean(row.is_major),
        views,
        viewers,
        readers,
        readRate: viewers > 0 ? Math.round((readers / viewers) * 100) : 0,
      };
    });

    const totalViews = items.reduce((sum, item) => sum + item.views, 0);
    const totalViewers = items.reduce((sum, item) => sum + item.viewers, 0);

    return NextResponse.json({
      totals: { versions: items.length, views: totalViews, viewers: totalViewers },
      items,
    });
  } catch (error) {
    console.error("changelog analytics failed", error);
    return NextResponse.json({ error: "Gagal memuat analitik" }, { status: 500 });
  }
}
