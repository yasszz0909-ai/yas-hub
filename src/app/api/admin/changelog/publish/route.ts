import { NextRequest, NextResponse } from "next/server";

import { checkAdminStatus } from "@/lib/admin-auth";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

interface VersionRow {
  version: string;
  release_date: string;
  description: string | null;
  is_major: boolean;
}

interface EntryRow {
  title: string;
  description: string | null;
  category: string;
}

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "Database tidak dikonfigurasi" }, { status: 503 });
  }

  const parsed = await readSafeJsonBody<{ version?: unknown }>(request);
  if (!parsed.ok) return parsed.response;
  const version = typeof parsed.data.version === "string" ? parsed.data.version.trim() : "";
  if (!version) {
    return NextResponse.json({ error: "Versi wajib diisi" }, { status: 400 });
  }

  try {
    const sql = getNeonSql();

    const versions = (await sql`
      SELECT version, release_date, description, is_major
      FROM changelog_versions WHERE version = ${version}
    `) as VersionRow[];
    if (versions.length === 0) {
      return NextResponse.json({ error: "Versi tidak ditemukan" }, { status: 404 });
    }

    const entries = (await sql`
      SELECT title, description, category FROM changelog_entries
      WHERE version = ${version}
      ORDER BY order_index ASC, created_at ASC
    `) as EntryRow[];

    const versionRow = versions[0];
    const lines: string[] = [];
    if (versionRow.description?.trim()) {
      lines.push(versionRow.description.trim(), "");
    }
    for (const entry of entries) {
      const title = String(entry.title ?? "").trim();
      if (!title) continue;
      lines.push(`• ${title}`);
      const description = typeof entry.description === "string" ? entry.description.trim() : "";
      if (description) lines.push(`  ${description}`);
    }
    if (lines.length === 0) lines.push(`• Rilis versi ${version}`);

    const announcementTitle = `Pembaruan Yas-Hub ${version} telah rilis`;
    const announcementId = crypto.randomUUID();
    const now = new Date().toISOString();

    await sql`
      CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        content_format TEXT DEFAULT 'plain',
        severity TEXT DEFAULT 'info',
        category TEXT DEFAULT 'system',
        target_role TEXT DEFAULT 'all',
        is_published BOOLEAN DEFAULT false,
        is_pinned BOOLEAN DEFAULT false,
        starts_at TIMESTAMPTZ,
        ends_at TIMESTAMPTZ,
        archived_at TIMESTAMPTZ,
        created_by TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;

    await sql`
      INSERT INTO announcements (
        id, title, content, content_format, severity, category, target_role,
        is_published, is_pinned, starts_at, created_by, created_at, updated_at
      ) VALUES (
        ${announcementId}, ${announcementTitle}, ${lines.join("\n")}, 'plain', 'info',
        'update', 'all', true, false, ${now}, ${adminCheck.userId ?? "admin"}, NOW(), NOW()
      )
    `;

    return NextResponse.json(
      { ok: true, announcementId, title: announcementTitle },
      { status: 201 },
    );
  } catch (error) {
    console.error("publish changelog announcement failed", error);
    return NextResponse.json({ error: "Gagal menerbitkan pengumuman" }, { status: 500 });
  }
}
