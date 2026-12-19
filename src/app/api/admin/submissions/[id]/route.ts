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
import {
  SUBMISSION_STATUSES,
  validateSubmissionTransition,
  type SubmissionStatus,
} from "@/lib/mini-app-lifecycle";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("mini_app_submissions")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ error: "Skema belum tersedia" }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal memuat pengajuan" }, { status: 500 });
    }
    if (!data) return NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });

    const { data: reviews } = await supabase
      .from("mini_app_submission_reviews")
      .select("*")
      .eq("submission_id", id)
      .order("created_at", { ascending: false });

    return NextResponse.json({ schemaReady: true, data, reviews: reviews ?? [] });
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
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  const parsed = await readSafeJsonBody<{ nextStatus?: unknown; notes?: unknown }>(request);
  if (!parsed.ok) return parsed.response;

  const nextStatus = typeof parsed.data?.nextStatus === "string" ? parsed.data.nextStatus : "";
  const notes = typeof parsed.data?.notes === "string" ? parsed.data.notes.trim().slice(0, 2000) : "";

  if (!(SUBMISSION_STATUSES as readonly string[]).includes(nextStatus)) {
    return NextResponse.json({ error: "Status tujuan tidak valid" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data: before } = await supabase
      .from("mini_app_submissions")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!before) return NextResponse.json({ error: "Pengajuan tidak ditemukan" }, { status: 404 });

    const check = validateSubmissionTransition({
      actorRole: "admin",
      actorUserId: adminCheck.userId,
      ownerUserId: String(before.developer_user_id),
      from: before.status as SubmissionStatus,
      to: nextStatus as SubmissionStatus,
    });

    if (!check.allowed) {
      return NextResponse.json({ error: check.reason }, { status: 409 });
    }

    const updates: Record<string, unknown> = {
      status: nextStatus,
      reviewer_notes: notes || before.reviewer_notes,
    };
    if (["approved", "rejected", "changes_requested"].includes(nextStatus)) {
      updates.reviewed_by = adminCheck.userId;
      updates.reviewed_at = new Date().toISOString();
    }
    if (nextStatus === "published") {
      updates.published_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("mini_app_submissions")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: "Gagal memperbarui status pengajuan" }, { status: 500 });
    }

    // Record review history
    await supabase.from("mini_app_submission_reviews").insert({
      submission_id: id,
      reviewer_user_id: adminCheck.userId,
      previous_status: before.status,
      next_status: nextStatus,
      notes,
    });

    await recordAdminAuditLog(supabase, {
      adminUserId: adminCheck.userId,
      action: "UPDATE",
      resourceType: "mini_app_submission",
      resourceId: id,
      beforeData: { status: before.status },
      afterData: { status: nextStatus, notes },
    });

    // Notify developer (best-effort)
    await supabase.from("notifications").insert({
      user_id: before.developer_user_id,
      type: "mini_app",
      title: `Pengajuan "${before.name}": ${nextStatus}`,
      body: notes || `Status pengajuan MiniApp Anda diperbarui menjadi ${nextStatus}.`,
      action_url: "/developer/submissions",
    });

    return NextResponse.json({ schemaReady: true, data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
