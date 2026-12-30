import { NextRequest, NextResponse } from "next/server";

import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { readSafeJsonBody } from "@/lib/api-utils";

const VALID_SEVERITIES = ["info", "warning", "success", "critical"] as const;
const VALID_CATEGORIES = ["system", "maintenance", "update", "feature", "important", "security"] as const;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.AUTOMATION_WEBHOOK_SECRET;
  if (!secret) return false;
  const provided = request.headers.get("x-automation-secret") ?? "";
  if (provided.length !== secret.length) return false;
  let diff = 0;
  for (let i = 0; i < secret.length; i += 1) {
    diff |= provided.charCodeAt(i) ^ secret.charCodeAt(i);
  }
  return diff === 0;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "Database tidak dikonfigurasi" }, { status: 503 });
  }

  const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (title.length < 1 || title.length > 160 || content.length < 1 || content.length > 4000) {
    return NextResponse.json({ error: "Judul atau konten tidak valid" }, { status: 400 });
  }

  const severity = VALID_SEVERITIES.includes(body.severity as any) ? body.severity : "info";
  const category = VALID_CATEGORIES.includes(body.category as any) ? body.category : "update";
  const targetApp =
    typeof body.targetApp === "string" && /^[a-z0-9-]{1,64}$/.test(body.targetApp.trim())
      ? body.targetApp.trim()
      : null;
  const ctaLabel =
    typeof body.ctaLabel === "string" && body.ctaLabel.trim()
      ? body.ctaLabel.trim().slice(0, 60)
      : null;
  const ctaUrl =
    typeof body.ctaUrl === "string" &&
    (body.ctaUrl.trim().startsWith("/") || /^https?:\/\//i.test(body.ctaUrl.trim()))
      ? body.ctaUrl.trim().slice(0, 500)
      : null;

  try {
    const sql = getNeonSql();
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
    await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS target_app TEXT`;
    await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS cta_label TEXT`;
    await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS cta_url TEXT`;

    // Dedupe: jangan kirim pengumuman berjudul sama dua kali dalam 24 jam.
    const existing = (await sql`
      SELECT id FROM announcements
      WHERE title = ${title} AND created_at > NOW() - INTERVAL '24 hours'
      LIMIT 1
    `) as Array<{ id: string }>;
    if (existing.length > 0) {
      return NextResponse.json({ ok: true, skipped: true, id: existing[0].id });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await sql`
      INSERT INTO announcements (
        id, title, content, content_format, severity, category,
        target_role, target_app, cta_label, cta_url,
        is_published, is_pinned, created_by, created_at, updated_at
      ) VALUES (
        ${id}, ${title}, ${content}, 'plain', ${severity}, ${category},
        'all', ${targetApp}, ${ctaLabel}, ${ctaUrl},
        true, false, 'automation', ${now}, ${now}
      )
    `;

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    console.error("automation announcement failed", error);
    return NextResponse.json({ error: "Gagal membuat pengumuman" }, { status: 500 });
  }
}
