import { NextRequest, NextResponse } from "next/server";

import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { createClient } from "@/lib/supabase/server";

async function currentUserId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ seen: null, authenticated: false }, { status: 401 });
  }
  if (!isNeonConfigured()) {
    return NextResponse.json({ seen: null, authenticated: true });
  }
  try {
    const sql = getNeonSql();
    await sql`
      CREATE TABLE IF NOT EXISTS changelog_seen (
        user_id TEXT NOT NULL,
        version TEXT NOT NULL,
        seen_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, version)
      )
    `;
    const rows = (await sql`
      SELECT version FROM changelog_seen
      WHERE user_id = ${userId}
      ORDER BY seen_at DESC
      LIMIT 1
    `) as Array<{ version: string }>;
    return NextResponse.json({ seen: rows[0]?.version ?? null, authenticated: true });
  } catch {
    return NextResponse.json({ seen: null, authenticated: true });
  }
}

export async function POST(request: NextRequest) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isNeonConfigured()) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  let version = "";
  try {
    const body = (await request.json()) as { version?: unknown };
    if (typeof body.version === "string") version = body.version.trim();
  } catch {
    // body tidak valid
  }
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
    return NextResponse.json({ error: "Versi tidak valid" }, { status: 400 });
  }

  try {
    const sql = getNeonSql();
    await sql`
      CREATE TABLE IF NOT EXISTS changelog_seen (
        user_id TEXT NOT NULL,
        version TEXT NOT NULL,
        seen_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (user_id, version)
      )
    `;
    await sql`
      INSERT INTO changelog_seen (user_id, version, seen_at)
      VALUES (${userId}, ${version}, NOW())
      ON CONFLICT (user_id, version) DO UPDATE SET seen_at = NOW()
    `;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan status baca" }, { status: 500 });
  }
}
