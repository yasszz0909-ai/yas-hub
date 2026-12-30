import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";
import { sendAdminWebhook } from "@/lib/admin-webhooks";

const VALID_SEVERITIES = ["info", "warning", "success", "critical"] as const;
const VALID_ROLES = ["all", "authenticated", "admin", "developer"] as const;
const VALID_CATEGORIES = ["system", "maintenance", "update", "feature", "important", "security"] as const;

function parseOptionalIsoDate(value: unknown): string | null | "invalid" {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return "invalid";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "invalid";
  return parsed.toISOString();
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

  // Targeting per mini-app + tombol CTA (migrasi aman untuk tabel lama).
  await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS target_app TEXT`;
  await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS cta_label TEXT`;
  await sql`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS cta_url TEXT`;
}

function sanitizeCtaUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url) return null;
  if (url.startsWith("/") || /^https?:\/\//i.test(url)) return url.slice(0, 500);
  return null;
}

function sanitizeCtaLabel(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const label = value.trim().slice(0, 60);
  return label || null;
}

function sanitizeTargetApp(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const slug = value.trim().toLowerCase();
  if (!slug) return null;
  return /^[a-z0-9-]{1,64}$/.test(slug) ? slug : null;
}

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  if (!isNeonConfigured()) {
    return NextResponse.json(
      { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } },
      { status: 503 }
    );
  }

  try {
    const sql = getNeonSql();
    await ensureTables(sql);

    const { searchParams } = new URL(request.url);
    const parsedPage = parseInt(searchParams.get("page") || "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const parsedLimit = parseInt(searchParams.get("limit") || "20", 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit >= 1 ? Math.min(100, parsedLimit) : 20;
    const search = (searchParams.get("search") || "").trim();
    const status = searchParams.get("status") || "";
    const severity = searchParams.get("severity") || "";

    const allRows = await sql`SELECT * FROM announcements ORDER BY is_pinned DESC, created_at DESC`;

    let filtered = allRows as any[];

    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title?.toLowerCase().includes(s) ||
          r.content?.toLowerCase().includes(s)
      );
    }
    if (status === "published") filtered = filtered.filter((r) => r.is_published);
    if (status === "draft") filtered = filtered.filter((r) => !r.is_published);
    if (VALID_SEVERITIES.includes(severity as any)) {
      filtered = filtered.filter((r) => r.severity === severity);
    }

    const total = filtered.length;
    const from = (page - 1) * limit;
    const paginated = filtered.slice(from, from + limit);

    return NextResponse.json({
      data: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat pengumuman" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  if (!isNeonConfigured()) {
    return NextResponse.json(
      { error: "Database tidak dikonfigurasi" },
      { status: 503 }
    );
  }

  try {
    const sql = getNeonSql();
    await ensureTables(sql);

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const {
      title,
      content,
      severity,
      category,
      targetRole,
      targetApp,
      contentFormat,
      ctaLabel,
      ctaUrl,
      isPinned,
      isPublished,
      startsAt,
      endsAt,
    } = body;

    if (!title || !content) {
      return NextResponse.json({ error: "Judul dan konten wajib diisi" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    const severityVal = VALID_SEVERITIES.includes(severity as any) ? severity : "info";
    const categoryVal = VALID_CATEGORIES.includes(category as any) ? category : "system";
    const roleVal = VALID_ROLES.includes(targetRole as any) ? targetRole : "all";
    const formatVal = contentFormat === "markdown" ? "markdown" : "plain";

    await sql`
      INSERT INTO announcements (
        id, title, content, content_format, severity, category,
        target_role, target_app, cta_label, cta_url,
        is_published, is_pinned, starts_at, ends_at,
        created_by, created_at, updated_at
      ) VALUES (
        ${id}, ${title}, ${content}, ${formatVal}, ${severityVal}, ${categoryVal},
        ${roleVal}, ${sanitizeTargetApp(targetApp)}, ${sanitizeCtaLabel(ctaLabel)},
        ${sanitizeCtaUrl(ctaUrl)}, ${Boolean(isPublished)}, ${Boolean(isPinned)},
        ${startsAt || null}, ${endsAt || null}, ${adminCheck.userId}, ${now}, ${now}
      )
    `;

    await sendAdminWebhook("announcement.created", {
      id,
      title: String(title).slice(0, 200),
      severity: severityVal,
      category: categoryVal,
      isPublished: Boolean(isPublished),
    });

    return NextResponse.json({ success: true, id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal membuat pengumuman" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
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
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID wajib" }, { status: 400 });
    }

    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

    const updatePromises: Promise<any>[] = [];

    if (body.title !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET title = ${body.title}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.content !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET content = ${body.content}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.severity !== undefined && VALID_SEVERITIES.includes(body.severity as any)) {
      updatePromises.push(sql`UPDATE announcements SET severity = ${body.severity}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.category !== undefined && VALID_CATEGORIES.includes(body.category as any)) {
      updatePromises.push(sql`UPDATE announcements SET category = ${body.category}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.isPublished !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET is_published = ${Boolean(body.isPublished)}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.isPinned !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET is_pinned = ${Boolean(body.isPinned)}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.startsAt !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET starts_at = ${body.startsAt || null}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.endsAt !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET ends_at = ${body.endsAt || null}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.targetRole !== undefined && VALID_ROLES.includes(body.targetRole as any)) {
      updatePromises.push(sql`UPDATE announcements SET target_role = ${body.targetRole}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.targetApp !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET target_app = ${sanitizeTargetApp(body.targetApp)}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.ctaLabel !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET cta_label = ${sanitizeCtaLabel(body.ctaLabel)}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.ctaUrl !== undefined) {
      updatePromises.push(sql`UPDATE announcements SET cta_url = ${sanitizeCtaUrl(body.ctaUrl)}, updated_at = NOW() WHERE id = ${id}`);
    }
    if (body.contentFormat !== undefined) {
      const formatVal = body.contentFormat === "markdown" ? "markdown" : "plain";
      updatePromises.push(sql`UPDATE announcements SET content_format = ${formatVal}, updated_at = NOW() WHERE id = ${id}`);
    }

    if (updatePromises.length === 0) {
      return NextResponse.json({ error: "Tidak ada field yang diupdate" }, { status: 400 });
    }

    await Promise.all(updatePromises);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal update pengumuman" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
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
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID wajib" }, { status: 400 });
    }

    await sql`DELETE FROM announcements WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus pengumuman" }, { status: 500 });
  }
}
