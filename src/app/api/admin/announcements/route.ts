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

const VALID_SEVERITIES = ["info", "warning", "success", "critical"] as const;
const VALID_ROLES = ["all", "authenticated", "admin"] as const;
const VALID_CATEGORIES = ["system", "maintenance", "update", "feature", "important"] as const;

function parseOptionalIsoDate(value: unknown): string | null | "invalid" {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return "invalid";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "invalid";
  return parsed.toISOString();
}

export async function GET(request: NextRequest) {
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

  try {
    const supabase = await createClient();
    // Auto-delete announcements older than ends_at + 30 days.
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    await supabase
      .from("announcements")
      .delete()
      .not("ends_at", "is", null)
      .lt("ends_at", cutoff);
    const { searchParams } = new URL(request.url);

    const parsedPage = parseInt(searchParams.get("page") || "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const parsedLimit = parseInt(searchParams.get("limit") || "20", 10);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit >= 1
        ? Math.min(100, parsedLimit)
        : 20;
    const search = (searchParams.get("search") || "").trim();
    const status = searchParams.get("status") || "";
    const severity = searchParams.get("severity") || "";

    let query = supabase
      .from("announcements")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (search) {
      const safeSearch = search.replace(/[%_,()]/g, "");
      if (safeSearch) {
        query = query.or(`title.ilike.%${safeSearch}%,content.ilike.%${safeSearch}%`);
      }
    }

    if (status === "published") query = query.eq("is_published", true);
    if (status === "draft") query = query.eq("is_published", false);
    if ((VALID_SEVERITIES as readonly string[]).includes(severity)) {
      query = query.eq("severity", severity);
    }

    const from = (page - 1) * limit;
    const { data, count, error } = await query.range(from, from + limit - 1);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          data: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
          schemaReady: false,
          message:
            "Tabel announcements belum tersedia. Tinjau lalu jalankan supabase/migrations/20261218_001_announcements.sql.",
        });
      }
      return NextResponse.json(
        { error: "Gagal memuat pengumuman" },
        { status: 500 }
      );
    }

    const total = count ?? 0;
    return NextResponse.json({
      data: data ?? [],
      schemaReady: true,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

  const parsed = await readSafeJsonBody<{
    title?: unknown;
    content?: unknown;
    severity?: unknown;
    category?: unknown;
    isPinned?: unknown;
    archivedAt?: unknown;
    targetRole?: unknown;
    isPublished?: unknown;
    startsAt?: unknown;
    endsAt?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const title = typeof parsed.data.title === "string" ? parsed.data.title.trim() : "";
  const content =
    typeof parsed.data.content === "string" ? parsed.data.content.trim() : "";
  const severity =
    typeof parsed.data.severity === "string" ? parsed.data.severity : "info";
  const category =
    typeof parsed.data.category === "string" ? parsed.data.category : "system";
  const isPinned = Boolean(parsed.data.isPinned);
  const archivedAt = parseOptionalIsoDate(parsed.data.archivedAt);
  const targetRole =
    typeof parsed.data.targetRole === "string" ? parsed.data.targetRole : "all";
  const isPublished = Boolean(parsed.data.isPublished);
  const startsAt = parseOptionalIsoDate(parsed.data.startsAt);
  const endsAt = parseOptionalIsoDate(parsed.data.endsAt);

  if (title.length < 1 || title.length > 160) {
    return NextResponse.json(
      { error: "Judul harus berisi 1–160 karakter" },
      { status: 400 }
    );
  }
  if (content.length < 1 || content.length > 4000) {
    return NextResponse.json(
      { error: "Isi pengumuman harus berisi 1–4000 karakter" },
      { status: 400 }
    );
  }
  if (!(VALID_SEVERITIES as readonly string[]).includes(severity)) {
    return NextResponse.json({ error: "Severity tidak valid" }, { status: 400 });
  }
  if (!(VALID_CATEGORIES as readonly string[]).includes(category)) {
    return NextResponse.json({ error: "Kategori pengumuman tidak valid" }, { status: 400 });
  }
  if (!(VALID_ROLES as readonly string[]).includes(targetRole)) {
    return NextResponse.json({ error: "Target role tidak valid" }, { status: 400 });
  }
  if (startsAt === "invalid" || endsAt === "invalid" || archivedAt === "invalid") {
    return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
  }
  if (startsAt && endsAt && new Date(endsAt) < new Date(startsAt)) {
    return NextResponse.json(
      { error: "Tanggal selesai harus setelah tanggal mulai" },
      { status: 400 }
    );
  }

  try {
    const supabase = await createClient();
    const insertPayload: Record<string, unknown> = {
      title,
      content,
      severity,
      target_role: targetRole,
      is_published: isPublished,
      starts_at: startsAt,
      ends_at: endsAt,
      created_by: adminCheck.userId,
      category,
      is_pinned: isPinned,
      archived_at: archivedAt,
    };
    const { data, error } = await supabase
      .from("announcements")
      .insert(insertPayload)
      .select("*")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel announcements belum tersedia di Supabase" },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: "Gagal membuat pengumuman" },
        { status: 500 }
      );
    }

    await recordAdminAuditLog(supabase, {
      adminUserId: adminCheck.userId,
      action: "CREATE",
      resourceType: "announcement",
      resourceId: String(data.id),
      afterData: data as Record<string, unknown>,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}
