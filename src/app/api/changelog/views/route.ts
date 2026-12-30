import { NextRequest, NextResponse } from "next/server";

import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { createClient } from "@/lib/supabase/server";

async function ensureViewsTable(sql: any): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS changelog_views (
      id BIGSERIAL PRIMARY KEY,
      version TEXT NOT NULL,
      user_id TEXT,
      viewed_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_changelog_views_version
    ON changelog_views (version)
  `;
}

export async function POST(request: NextRequest) {
  if (!isNeonConfigured()) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  let version = "";
  try {
    const body = (await request.json()) as { version?: unknown };
    if (typeof body.version === "string") version = body.version.trim();
  } catch {
    // ignore
  }
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
    return NextResponse.json({ error: "Versi tidak valid" }, { status: 400 });
  }

  let userId: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  } catch {
    userId = null;
  }

  try {
    const sql = getNeonSql();
    await ensureViewsTable(sql);
    await sql`
      INSERT INTO changelog_views (version, user_id)
      VALUES (${version}, ${userId})
    `;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal mencatat tampilan" }, { status: 500 });
  }
}
