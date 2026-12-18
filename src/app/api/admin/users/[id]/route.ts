import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { recordAdminAuditLog } from "@/lib/admin-audit";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type UserAction = "ban" | "unban" | "promote" | "demote";
const VALID_ACTIONS: readonly UserAction[] = ["ban", "unban", "promote", "demote"];

async function countAdmins(
  adminClient: ReturnType<typeof createAdminClient>
): Promise<number | null> {
  const { count, error } = await adminClient
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");
  if (error) return null;
  return count ?? 0;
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

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server.",
      },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "ID pengguna tidak valid" }, { status: 400 });
  }

  const parsed = await readSafeJsonBody<{ action?: unknown; reason?: unknown }>(
    request
  );
  if (!parsed.ok) return parsed.response;

  const action =
    typeof parsed.data.action === "string"
      ? (parsed.data.action as UserAction)
      : ("" as UserAction);
  const reason =
    typeof parsed.data.reason === "string"
      ? parsed.data.reason.trim().slice(0, 300)
      : "";

  if (!VALID_ACTIONS.includes(action)) {
    return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
  }

  // Self-action safeguard
  if (id === adminCheck.userId && (action === "ban" || action === "demote")) {
    return NextResponse.json(
      { error: "Admin tidak dapat memblokir atau menurunkan role akun sendiri." },
      { status: 400 }
    );
  }

  try {
    const adminClient = createAdminClient();
    const sessionClient = await createClient();

    const { data: targetUserRes, error: targetErr } =
      await adminClient.auth.admin.getUserById(id);

    if (targetErr || !targetUserRes?.user) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan" },
        { status: 404 }
      );
    }

    const { data: currentProfile, error: profileErr } = await adminClient
      .from("profiles")
      .select("id, role")
      .eq("id", id)
      .maybeSingle();

    if (profileErr && !isSupabaseSchemaMissingError(profileErr)) {
      return NextResponse.json(
        { error: "Gagal membaca profil pengguna" },
        { status: 500 }
      );
    }

    const currentRole = String(currentProfile?.role ?? "user");

    // Last-admin safeguard
    if (currentRole === "admin" && (action === "demote" || action === "ban")) {
      const adminCount = await countAdmins(adminClient);
      if (adminCount === null) {
        return NextResponse.json(
          { error: "Gagal memverifikasi jumlah admin aktif" },
          { status: 500 }
        );
      }
      if (adminCount <= 1) {
        return NextResponse.json(
          {
            error:
              "Tidak dapat memblokir atau menurunkan admin terakhir di platform.",
          },
          { status: 409 }
        );
      }
    }

    if (action === "ban") {
      const { error } = await adminClient.auth.admin.updateUserById(id, {
        ban_duration: "876000h", // ~100 years until explicitly unbanned
      });
      if (error) {
        return NextResponse.json(
          { error: "Gagal memblokir pengguna" },
          { status: 500 }
        );
      }
    } else if (action === "unban") {
      const { error } = await adminClient.auth.admin.updateUserById(id, {
        ban_duration: "none",
      });
      if (error) {
        return NextResponse.json(
          { error: "Gagal membuka blokir pengguna" },
          { status: 500 }
        );
      }
    } else if (action === "promote" || action === "demote") {
      if (profileErr && isSupabaseSchemaMissingError(profileErr)) {
        return NextResponse.json(
          { error: "Tabel profiles belum tersedia di Supabase" },
          { status: 503 }
        );
      }
      const nextRole = action === "promote" ? "admin" : "user";
      const { error } = await adminClient
        .from("profiles")
        .upsert({ id, role: nextRole }, { onConflict: "id" });
      if (error) {
        return NextResponse.json(
          { error: "Gagal memperbarui role pengguna" },
          { status: 500 }
        );
      }
    }

    await recordAdminAuditLog(sessionClient, {
      adminUserId: adminCheck.userId,
      action: action.toUpperCase(),
      resourceType: "user",
      resourceId: id,
      beforeData: {
        role: currentRole,
        email: targetUserRes.user.email ?? null,
      },
      afterData: {
        action,
        role:
          action === "promote"
            ? "admin"
            : action === "demote"
            ? "user"
            : currentRole,
        ...(reason ? { reason } : {}),
      },
    });

    return NextResponse.json({
      success: true,
      action,
      userId: id,
    });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}
