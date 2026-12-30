import { NextRequest, NextResponse } from "next/server";

import { checkAdminStatus } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/api-utils";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

interface CountRow {
  announcement_id: string;
  count: number;
}

interface AnnouncementRow {
  id: string;
  title: string;
  severity: string;
  is_published: boolean;
  starts_at: string | null;
  created_at: string;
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
      CREATE TABLE IF NOT EXISTS announcement_reads (
        announcement_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        read_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (announcement_id, user_id)
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS announcement_dismisses (
        announcement_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        dismissed_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (announcement_id, user_id)
      )
    `;

    const announcements = (await sql`
      SELECT id, title, severity, is_published, starts_at, created_at
      FROM announcements
      ORDER BY created_at DESC
      LIMIT 100
    `) as AnnouncementRow[];

    const reads = (await sql`
      SELECT announcement_id, COUNT(*)::int AS count
      FROM announcement_reads GROUP BY announcement_id
    `) as CountRow[];
    const dismisses = (await sql`
      SELECT announcement_id, COUNT(*)::int AS count
      FROM announcement_dismisses GROUP BY announcement_id
    `) as CountRow[];

    const readMap = new Map(reads.map((row) => [row.announcement_id, Number(row.count)]));
    const dismissMap = new Map(dismisses.map((row) => [row.announcement_id, Number(row.count)]));

    const items = announcements.map((row) => {
      const readCount = readMap.get(row.id) ?? 0;
      const dismissCount = dismissMap.get(row.id) ?? 0;
      const views = readCount + dismissCount;
      return {
        id: row.id,
        title: row.title,
        severity: row.severity,
        isPublished: row.is_published,
        startsAt: row.starts_at,
        createdAt: row.created_at,
        reads: readCount,
        dismisses: dismissCount,
        openRate: views > 0 ? Math.round((readCount / views) * 100) : 0,
        dismissRate: views > 0 ? Math.round((dismissCount / views) * 100) : 0,
      };
    });

    const totalReads = reads.reduce((sum, row) => sum + Number(row.count), 0);
    const totalDismisses = dismisses.reduce((sum, row) => sum + Number(row.count), 0);

    return NextResponse.json({
      totals: {
        announcements: announcements.length,
        published: announcements.filter((row) => row.is_published).length,
        reads: totalReads,
        dismisses: totalDismisses,
        openRate:
          totalReads + totalDismisses > 0
            ? Math.round((totalReads / (totalReads + totalDismisses)) * 100)
            : 0,
      },
      items,
    });
  } catch (error) {
    console.error("announcement analytics failed", error);
    return NextResponse.json({ error: "Gagal memuat analitik" }, { status: 500 });
  }
}
