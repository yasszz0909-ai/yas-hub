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

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_STATUSES = ["pending", "approved", "suspended", "rejected"] as const;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin || !adminCheck.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  const parsed = await readSafeJsonBody<{
    verificationStatus?: unknown;
    isActive?: unknown;
    reviewNote?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const verificationStatus =
    typeof parsed.data?.verificationStatus === "string"
      ? parsed.data.verificationStatus
      : "";
  if (!(ALLOWED_STATUSES as readonly string[]).includes(verificationStatus)) {
    return NextResponse.json({ error: "Status verifikasi tidak valid" }, { status: 400 });
  }

  const isActive =
    verificationStatus === "approved"
      ? parsed.data?.isActive !== false
      : false;
  const reviewNote =
    typeof parsed.data?.reviewNote === "string"
      ? parsed.data.reviewNote.trim().slice(0, 1000)
      : "";

  try {
    const supabase = await createClient();
    const { data: before } = await supabase
      .from("developer_profiles")
      .select("*")
      .eq("user_id", id)
      .maybeSingle();

    if (!before) {
      return NextResponse.json({ error: "Profil developer tidak ditemukan" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("developer_profiles")
      .update({
        verification_status: verificationStatus,
        is_active: isActive,
        review_note: reviewNote || null,
        reviewed_by: adminCheck.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("user_id", id)
      .select("*")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ error: "Skema developer belum tersedia" }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal memperbarui status developer" }, { status: 500 });
    }

    await recordAdminAuditLog(supabase, {
      adminUserId: adminCheck.userId,
      action: "UPDATE",
      resourceType: "developer_profile",
      resourceId: id,
      beforeData: before as Record<string, unknown>,
      afterData: data as Record<string, unknown>,
    });

    // Notify developer (best-effort)
    await supabase.from("notifications").insert({
      user_id: id,
      type: "system",
      title: `Status Developer: ${verificationStatus}`,
      body: reviewNote || "Status verifikasi akun developer Anda telah diperbarui oleh Admin.",
      action_url: "/developer",
    });

    return NextResponse.json({ schemaReady: true, data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
