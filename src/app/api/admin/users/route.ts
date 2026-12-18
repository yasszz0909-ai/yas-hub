import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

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

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        data: [],
        configured: false,
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server. Fitur manajemen pengguna memerlukan service role key server-side.",
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      },
      { status: 503 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const parsedPage = parseInt(searchParams.get("page") || "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const parsedLimit = parseInt(searchParams.get("limit") || "20", 10);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit >= 1
        ? Math.min(50, parsedLimit)
        : 20;
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const roleFilter = searchParams.get("role") || "";
    const statusFilter = searchParams.get("status") || "";

    const adminClient = createAdminClient();
    const { data: usersPage, error: listError } =
      await adminClient.auth.admin.listUsers({
        page,
        perPage: limit,
      });

    if (listError) {
      return NextResponse.json(
        { error: "Gagal mengambil daftar pengguna" },
        { status: 500 }
      );
    }

    const users = usersPage?.users ?? [];
    const userIds = users.map((u) => u.id);

    const roleMap = new Map<string, string>();
    if (userIds.length > 0) {
      const { data: profiles, error: profileErr } = await adminClient
        .from("profiles")
        .select("id, role")
        .in("id", userIds);

      if (!profileErr && profiles) {
        for (const row of profiles) {
          roleMap.set(String(row.id), String(row.role ?? "user"));
        }
      } else if (profileErr && !isSupabaseSchemaMissingError(profileErr)) {
        console.warn("Unable to read profiles for admin user list:", profileErr.message);
      }
    }

    const nowMs = Date.now();
    let mapped = users.map((u) => {
      const bannedUntil =
        "banned_until" in u && typeof u.banned_until === "string"
          ? u.banned_until
          : null;
      const isBanned = Boolean(bannedUntil && new Date(bannedUntil).getTime() > nowMs);
      const role = roleMap.get(u.id) || "user";
      const provider =
        typeof u.app_metadata?.provider === "string"
          ? u.app_metadata.provider
          : "google";

      return {
        id: u.id,
        email: u.email ?? "",
        fullName:
          typeof u.user_metadata?.full_name === "string"
            ? u.user_metadata.full_name
            : typeof u.user_metadata?.name === "string"
            ? u.user_metadata.name
            : null,
        avatarUrl:
          typeof u.user_metadata?.avatar_url === "string"
            ? u.user_metadata.avatar_url
            : null,
        provider,
        role,
        isBanned,
        bannedUntil,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
      };
    });

    if (search) {
      mapped = mapped.filter(
        (u) =>
          u.email.toLowerCase().includes(search) ||
          (u.fullName?.toLowerCase().includes(search) ?? false) ||
          u.id.toLowerCase().includes(search)
      );
    }

    if (roleFilter === "admin" || roleFilter === "user") {
      mapped = mapped.filter((u) => u.role === roleFilter);
    }

    if (statusFilter === "banned") {
      mapped = mapped.filter((u) => u.isBanned);
    } else if (statusFilter === "active") {
      mapped = mapped.filter((u) => !u.isBanned);
    }

    const totalFromSupabase =
      "total" in usersPage && typeof usersPage.total === "number"
        ? usersPage.total
        : users.length;

    return NextResponse.json({
      data: mapped,
      configured: true,
      pagination: {
        page,
        limit,
        total: totalFromSupabase,
        totalPages: Math.max(1, Math.ceil(totalFromSupabase / limit)),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}
