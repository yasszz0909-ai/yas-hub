import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { recordAdminAuditLog } from "@/lib/admin-audit";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_SEVERITIES = ["info", "warning", "success", "critical"] as const;
const VALID_ROLES = ["all", "authenticated", "admin"] as const;
const VALID_CATEGORIES = ["system", "maintenance", "update", "feature", "important"] as const;

function parseOptionalIsoDate(value: unknown): string | null | "invalid" {
  if (value === null || value === "") return null;
  if (value === undefined) return null;
  if (typeof value !== "string") return "invalid";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "invalid";
  return parsed.toISOString();
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    ADMIN_RATE_LIMIT,
    adminCheck.userId
  );
  if (rateLimited) return rateLimited;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel announcements belum tersedia" },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal memuat pengumuman" }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Pengumuman tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin || !adminCheck.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    ADMIN_RATE_LIMIT,
    adminCheck.userId
  );
  if (rateLimited) return rateLimited;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
  if (!parsed.ok) return parsed.response;

  const updates: Record<string, unknown> = {};
  const body = parsed.data;

  if ("title" in body) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (title.length < 1 || title.length > 160) {
      return NextResponse.json(
        { error: "Judul harus berisi 1–160 karakter" },
        { status: 400 }
      );
    }
    updates.title = title;
  }

  if ("content" in body) {
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (content.length < 1 || content.length > 4000) {
      return NextResponse.json(
        { error: "Isi pengumuman harus berisi 1–4000 karakter" },
        { status: 400 }
      );
    }
    updates.content = content;
  }

  if ("severity" in body) {
    const severity = typeof body.severity === "string" ? body.severity : "";
    if (!(VALID_SEVERITIES as readonly string[]).includes(severity)) {
      return NextResponse.json({ error: "Severity tidak valid" }, { status: 400 });
    }
    updates.severity = severity;
  }

  if ("targetRole" in body) {
    const targetRole = typeof body.targetRole === "string" ? body.targetRole : "";
    if (!(VALID_ROLES as readonly string[]).includes(targetRole)) {
      return NextResponse.json({ error: "Target role tidak valid" }, { status: 400 });
    }
    updates.target_role = targetRole;
  }

  if ("isPublished" in body) {
    updates.is_published = Boolean(body.isPublished);
  }

  if ("category" in body) {
    const category = typeof body.category === "string" ? body.category : "";
    if (!(VALID_CATEGORIES as readonly string[]).includes(category)) {
      return NextResponse.json({ error: "Kategori tidak valid" }, { status: 400 });
    }
    updates.category = category;
  }

  if ("isPinned" in body) {
    updates.is_pinned = Boolean(body.isPinned);
  }

  if ("archivedAt" in body) {
    const archivedAt = parseOptionalIsoDate(body.archivedAt);
    if (archivedAt === "invalid") {
      return NextResponse.json({ error: "archivedAt tidak valid" }, { status: 400 });
    }
    updates.archived_at = archivedAt;
  }

  if ("startsAt" in body) {
    const startsAt = parseOptionalIsoDate(body.startsAt);
    if (startsAt === "invalid") {
      return NextResponse.json({ error: "startsAt tidak valid" }, { status: 400 });
    }
    updates.starts_at = startsAt;
  }

  if ("endsAt" in body) {
    const endsAt = parseOptionalIsoDate(body.endsAt);
    if (endsAt === "invalid") {
      return NextResponse.json({ error: "endsAt tidak valid" }, { status: 400 });
    }
    updates.ends_at = endsAt;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Tidak ada perubahan" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data: before } = await supabase
      .from("announcements")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!before) {
      return NextResponse.json({ error: "Pengumuman tidak ditemukan" }, { status: 404 });
    }

    const effectiveStart = ("starts_at" in updates ? updates.starts_at : before.starts_at) as
      | string
      | null;
    const effectiveEnd = ("ends_at" in updates ? updates.ends_at : before.ends_at) as
      | string
      | null;
    if (effectiveStart && effectiveEnd && new Date(effectiveEnd) < new Date(effectiveStart)) {
      return NextResponse.json(
        { error: "Tanggal selesai harus setelah tanggal mulai" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("announcements")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Gagal memperbarui pengumuman" },
        { status: 500 }
      );
    }

    await recordAdminAuditLog(supabase, {
      adminUserId: adminCheck.userId,
      action: "UPDATE",
      resourceType: "announcement",
      resourceId: id,
      beforeData: before as Record<string, unknown>,
      afterData: data as Record<string, unknown>,
    });

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin || !adminCheck.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    ADMIN_RATE_LIMIT,
    adminCheck.userId
  );
  if (rateLimited) return rateLimited;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data: before } = await supabase
      .from("announcements")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!before) {
      return NextResponse.json({ error: "Pengumuman tidak ditemukan" }, { status: 404 });
    }

    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: "Gagal menghapus pengumuman" }, { status: 500 });
    }

    await recordAdminAuditLog(supabase, {
      adminUserId: adminCheck.userId,
      action: "DELETE",
      resourceType: "announcement",
      resourceId: id,
      beforeData: before as Record<string, unknown>,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
