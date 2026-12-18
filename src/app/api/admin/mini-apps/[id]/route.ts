import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { MINIAPP_CATEGORIES, IMPLEMENTATION_STATUSES, AVAILABILITY_STATUSES, MINIAPP_VERSION_REGEX } from "@/mini-apps/constants";
import { clearMiniAppsCache } from "@/mini-apps/dynamic-registry";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(
    request,
    ADMIN_RATE_LIMIT,
    adminCheck.userId
  );
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const supabase = await createClient();
    const { id } = await params;

    const { data, error } = await supabase
      .from("mini_apps")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "MiniApp tidak ditemukan" }, { status: 404 });
      }
      console.error("Error fetching mini app:", error);
      return NextResponse.json({ error: "Failed to fetch mini app" }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Unexpected error in GET /api/admin/mini-apps/[id]:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

const KEBAB_CASE_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(
    request,
    ADMIN_RATE_LIMIT,
    adminCheck.userId
  );
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const parsed = await readSafeJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

    const supabase = await createClient();
    const { id } = await params;

    if (!id || id.trim() === "") {
      return NextResponse.json({ error: "ID MiniApp tidak valid" }, { status: 400 });
    }

    const {
      slug,
      name,
      description,
      category,
      implementationStatus,
      availabilityStatus,
      version,
      icon,
      authRequired,
      entryPoint,
      tags,
      permissions,
      author,
      sortOrder,
    } = body;

    const errors: string[] = [];

    if (slug !== undefined) {
      if (!slug || typeof slug !== "string" || slug.trim() === "" || slug.trim().length > 64 || !KEBAB_CASE_REGEX.test(slug.trim())) {
        errors.push("Slug wajib berupa format kebab-case (maks 64 karakter)");
      }
    }

    if (name !== undefined && (!name || typeof name !== "string" || name.trim() === "" || name.trim().length > 120)) {
      errors.push("Nama tidak boleh kosong (maks 120 karakter)");
    }

    if (description !== undefined && (!description || typeof description !== "string" || description.trim() === "" || description.trim().length > 1000)) {
      errors.push("Deskripsi tidak boleh kosong (maks 1000 karakter)");
    }

    if (category !== undefined && (typeof category !== "string" || !MINIAPP_CATEGORIES.includes(category))) {
      errors.push(`Kategori tidak valid. Harus salah satu: ${MINIAPP_CATEGORIES.join(", ")}`);
    }

    if (implementationStatus !== undefined && (typeof implementationStatus !== "string" || !IMPLEMENTATION_STATUSES.includes(implementationStatus))) {
      errors.push(`Status implementasi tidak valid. Harus salah satu: ${IMPLEMENTATION_STATUSES.join(", ")}`);
    }

    if (availabilityStatus !== undefined && (typeof availabilityStatus !== "string" || !AVAILABILITY_STATUSES.includes(availabilityStatus))) {
      errors.push(`Status ketersediaan tidak valid. Harus salah satu: ${AVAILABILITY_STATUSES.join(", ")}`);
    }

    if (version !== undefined && (!version || typeof version !== "string" || !MINIAPP_VERSION_REGEX.test(version.trim()))) {
      errors.push("Version tidak valid. Gunakan format semver (contoh: 1.0.0)");
    }

    if (icon !== undefined && (!icon || typeof icon !== "string" || icon.trim() === "" || icon.trim().length > 32)) {
      errors.push("Icon tidak boleh kosong (maks 32 karakter)");
    }

    if (authRequired !== undefined && typeof authRequired !== "boolean") {
      errors.push("authRequired harus berupa boolean");
    }

    if (tags !== undefined && (!Array.isArray(tags) || tags.some((t) => typeof t !== "string"))) {
      errors.push("Tags harus berupa array string");
    }

    if (permissions !== undefined && (!Array.isArray(permissions) || permissions.some((p) => typeof p !== "string"))) {
      errors.push("Permissions harus berupa array string");
    }

    if (author !== undefined && (typeof author !== "string" || author.trim() === "" || author.trim().length > 120)) {
      errors.push("Author tidak boleh kosong (maks 120 karakter)");
    }

    if (sortOrder !== undefined && (typeof sortOrder !== "number" || !Number.isInteger(sortOrder))) {
      errors.push("sortOrder harus berupa bilangan bulat");
    }

    if (entryPoint !== undefined && entryPoint !== null && (typeof entryPoint !== "string" || entryPoint.trim().length > 120)) {
      errors.push("Entry point tidak valid (maks 120 karakter)");
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: "Validasi gagal", details: errors }, { status: 400 });
    }

    let effectiveImplStatus = implementationStatus as string | undefined;
    let effectiveEntryPoint =
      entryPoint === undefined
        ? undefined
        : entryPoint === null
          ? null
          : (entryPoint as string).trim() || null;

    if (implementationStatus !== undefined || entryPoint !== undefined) {
      if (effectiveImplStatus === undefined || effectiveEntryPoint === undefined) {
        const { data: existingApp, error: existingError } = await supabase
          .from("mini_apps")
          .select("implementation_status, entry_point")
          .eq("id", id)
          .single();

        if (existingError) {
          if (existingError.code === "PGRST116") {
            return NextResponse.json({ error: "MiniApp tidak ditemukan" }, { status: 404 });
          }
          return NextResponse.json({ error: "Gagal memverifikasi MiniApp" }, { status: 500 });
        }

        if (effectiveImplStatus === undefined) {
          effectiveImplStatus = existingApp.implementation_status;
        }
        if (effectiveEntryPoint === undefined) {
          effectiveEntryPoint = existingApp.entry_point;
        }
      }

      if (effectiveImplStatus === "implemented" && (!effectiveEntryPoint || effectiveEntryPoint.trim() === "")) {
        return NextResponse.json(
          { error: "Validasi gagal", details: ["Entry point wajib diisi untuk MiniApp implemented"] },
          { status: 400 }
        );
      }

      if (effectiveImplStatus === "planned" && typeof entryPoint === "string" && entryPoint.trim() !== "") {
        return NextResponse.json(
          { error: "Validasi gagal", details: ["Entry point harus kosong untuk MiniApp planned"] },
          { status: 400 }
        );
      }
    }

    const rpcEntryPoint =
      effectiveImplStatus === "planned"
        ? ""
        : entryPoint === undefined
          ? null
          : typeof entryPoint === "string"
            ? entryPoint.trim()
            : "";

    // Use atomic RPC function for UPDATE
    const { data, error } = await supabase.rpc("mini_app_mutate", {
      p_action: "UPDATE",
      p_id: id,
      p_slug: typeof slug === "string" ? slug.trim() : null,
      p_name: typeof name === "string" ? name.trim() : null,
      p_description: typeof description === "string" ? description.trim() : null,
      p_category: category ?? null,
      p_implementation_status: implementationStatus ?? null,
      p_availability_status: availabilityStatus ?? null,
      p_version: typeof version === "string" ? version.trim() : null,
      p_icon: typeof icon === "string" ? icon.trim() : null,
      p_auth_required: typeof authRequired === "boolean" ? authRequired : null,
      p_entry_point: rpcEntryPoint,
      p_tags: Array.isArray(tags) ? tags.map((t) => t.trim()).filter(Boolean) : null,
      p_permissions: Array.isArray(permissions) ? permissions.map((p) => p.trim()).filter(Boolean) : null,
      p_author: typeof author === "string" ? author.trim() : null,
      p_sort_order: typeof sortOrder === "number" ? sortOrder : null,
    });

    if (error) {
      console.error("Error updating mini app:", error);
      if (error.message.includes("Slug already in use")) {
        return NextResponse.json({ error: "Slug sudah digunakan" }, { status: 409 });
      }
      if (error.message.includes("Entry point already in use")) {
        return NextResponse.json({ error: "Entry point sudah digunakan oleh MiniApp lain" }, { status: 409 });
      }
      if (error.message.includes("MiniApp not found")) {
        return NextResponse.json({ error: "MiniApp tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json({ error: "Gagal memperbarui MiniApp" }, { status: 500 });
    }

    // Invalidate cache after mutation
    clearMiniAppsCache();

    return NextResponse.json({ data: data?.data ?? data });
  } catch (error) {
    console.error("Unexpected error in PATCH /api/admin/mini-apps/[id]:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(
    request,
    ADMIN_RATE_LIMIT,
    adminCheck.userId
  );
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const supabase = await createClient();
    const { id } = await params;

    if (!id || id.trim() === "") {
      return NextResponse.json({ error: "ID MiniApp tidak valid" }, { status: 400 });
    }

    // Use atomic RPC function for DEPRECATE (soft delete)
    const { data, error } = await supabase.rpc("mini_app_mutate", {
      p_action: "DEPRECATE",
      p_id: id,
      p_slug: null,
      p_name: null,
      p_description: null,
      p_category: null,
      p_implementation_status: null,
      p_availability_status: null,
      p_version: null,
      p_icon: null,
      p_auth_required: null,
      p_entry_point: null,
      p_tags: null,
      p_permissions: null,
      p_author: null,
      p_sort_order: null,
    });

    if (error) {
      console.error("Error deprecating mini app:", error);
      if (error.message.includes("MiniApp not found")) {
        return NextResponse.json({ error: "MiniApp tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json({ error: "Gagal menonaktifkan MiniApp" }, { status: 500 });
    }

    // Invalidate cache after mutation
    clearMiniAppsCache();

    return NextResponse.json({ data: data?.data ?? data, message: "MiniApp dinonaktifkan (soft delete)" });
  } catch (error) {
    console.error("Unexpected error in DELETE /api/admin/mini-apps/[id]:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}