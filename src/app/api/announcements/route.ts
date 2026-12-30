import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

interface Announcement {
  id: string;
  title: string;
  content: string;
  content_format: string;
  severity: "info" | "warning" | "success" | "critical";
  category:
    | "system"
    | "maintenance"
    | "update"
    | "feature"
    | "important"
    | "security";
  target_role: "all" | "authenticated" | "admin" | "developer";
  is_published: boolean;
  is_pinned: boolean;
  starts_at: string | null;
  ends_at: string | null;
  archived_at: string | null;
  target_app: string | null;
  cta_label: string | null;
  cta_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

async function ensureTables(sql: any): Promise<void> {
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
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS announcement_reads (
      announcement_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      read_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (announcement_id, user_id)
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS announcement_dismisses (
      announcement_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      dismissed_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (announcement_id, user_id)
    );
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_announcements_active
    ON announcements (is_published, starts_at, ends_at)
  `;

  await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS target_app TEXT`;
  await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS cta_label TEXT`;
  await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS cta_url TEXT`;
}

export async function GET(request: NextRequest) {
  if (!isNeonConfigured()) {
    return NextResponse.json({ data: [] });
  }

  try {
    const sql = getNeonSql();
    await ensureTables(sql);

    const { searchParams } = new URL(request.url);

    let userId: string | null = null;
    if (isSupabaseConfigured()) {
      try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) userId = user.id;
      } catch {
        // ignore
      }
    }

    const now = new Date().toISOString();

    // Fetch active announcements
    const rows = await sql`
      SELECT * FROM announcements
      WHERE is_published = true
        AND archived_at IS NULL
        AND starts_at <= ${now}
        AND (ends_at IS NULL OR ends_at > ${now})
      ORDER BY is_pinned DESC, created_at DESC
    `;

    // Fetch dismissed announcement IDs for this user
    let dismissedIds: string[] = [];
    if (userId) {
      const dismissed = await sql`
        SELECT announcement_id FROM announcement_dismisses WHERE user_id = ${userId}
      `;
      dismissedIds = dismissed.map((r: any) => r.announcement_id);
    }

    // Targeting: pengumuman dengan target_app hanya tampil di MiniApp tersebut.
    const appScope = (searchParams.get("app") || "").trim().toLowerCase();
    const scoped = (rows as Announcement[]).filter((item) => {
      const targetApp = typeof item.target_app === "string" ? item.target_app : "";
      return appScope ? !targetApp || targetApp === appScope : !targetApp;
    });

    // Filter out dismissed
    const active = scoped.filter((item) => !dismissedIds.includes(item.id));

    return NextResponse.json({ data: active });
  } catch {
    return NextResponse.json({ data: [] });
  }
}

export async function POST(request: NextRequest) {
  if (!isNeonConfigured()) {
    return NextResponse.json(
      { error: "Database tidak dikonfigurasi" },
      { status: 503 }
    );
  }

  try {
    const sql = getNeonSql();
    await ensureTables(sql);

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const action = searchParams.get("action"); // "read" | "dismiss"

    let userId: string | null = null;
    if (isSupabaseConfigured()) {
      try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) userId = user.id;
      } catch {
        // ignore
      }
    }

    if (!id || !action || !userId) {
      return NextResponse.json({ error: "Parameter tidak lengkap" }, { status: 400 });
    }

    if (action === "read") {
      await sql`
        INSERT INTO announcement_reads (announcement_id, user_id, read_at)
        VALUES (${id}, ${userId}, NOW())
        ON CONFLICT (announcement_id, user_id) DO NOTHING
      `;
      return NextResponse.json({ success: true });
    }

    if (action === "dismiss") {
      await sql`
        INSERT INTO announcement_dismisses (announcement_id, user_id, dismissed_at)
        VALUES (${id}, ${userId}, NOW())
        ON CONFLICT (announcement_id, user_id) DO NOTHING
      `;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
