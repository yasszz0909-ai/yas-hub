import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { MINIAPP_CATEGORIES, IMPLEMENTATION_STATUSES, AVAILABILITY_STATUSES, MINIAPP_VERSION_REGEX } from "@/mini-apps/constants";
import { clearMiniAppsCache } from "@/mini-apps/dynamic-registry";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createClient();
    const { id } = await params;
    const body = await request.json();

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
      if (!slug || typeof slug !== "string" || slug.trim() === "") {
        errors.push("Slug tidak boleh kosong");
      }
    }

    if (name !== undefined && (!name || typeof name !== "string" || name.trim() === "")) {
      errors.push("Nama tidak boleh kosong");
    }

    if (description !== undefined && (!description || typeof description !== "string" || description.trim() === "")) {
      errors.push("Deskripsi tidak boleh kosong");
    }

    if (category !== undefined && !MINIAPP_CATEGORIES.includes(category)) {
      errors.push(`Kategori tidak valid. Harus salah satu: ${MINIAPP_CATEGORIES.join(", ")}`);
    }

    if (implementationStatus !== undefined && !IMPLEMENTATION_STATUSES.includes(implementationStatus)) {
      errors.push(`Status implementasi tidak valid. Harus salah satu: ${IMPLEMENTATION_STATUSES.join(", ")}`);
    }

    if (availabilityStatus !== undefined && !AVAILABILITY_STATUSES.includes(availabilityStatus)) {
      errors.push(`Status ketersediaan tidak valid. Harus salah satu: ${AVAILABILITY_STATUSES.join(", ")}`);
    }

    if (version !== undefined && (!version || typeof version !== "string" || !MINIAPP_VERSION_REGEX.test(version))) {
      errors.push("Version tidak valid. Gunakan format semver (contoh: 1.0.0)");
    }

    if (icon !== undefined && (!icon || typeof icon !== "string" || icon.trim() === "")) {
      errors.push("Icon tidak boleh kosong");
    }

    // Validasi entryPoint berdasarkan implementationStatus
    if (implementationStatus !== undefined || entryPoint !== undefined) {
      // We need to check the current implementation status if not provided in body
      // For now, just validate if both are provided
      if (implementationStatus === "implemented" && (!entryPoint || entryPoint.trim() === "")) {
        errors.push("Entry point wajib diisi untuk MiniApp implemented");
      }
      if (implementationStatus === "planned" && entryPoint && entryPoint.trim() !== "") {
        errors.push("Entry point harus kosong untuk MiniApp planned");
      }
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: "Validasi gagal", details: errors }, { status: 400 });
    }

    // Use atomic RPC function for UPDATE
    const { data, error } = await supabase.rpc("mini_app_mutate", {
      p_action: "UPDATE",
      p_id: id,
      p_slug: slug ?? null,
      p_name: name ?? null,
      p_description: description ?? null,
      p_category: category ?? null,
      p_implementation_status: implementationStatus ?? null,
      p_availability_status: availabilityStatus ?? null,
      p_version: version ?? null,
      p_icon: icon ?? null,
      p_auth_required: authRequired ?? false,
      p_entry_point: entryPoint ?? null,
      p_tags: tags ?? null,
      p_permissions: permissions ?? null,
      p_author: author ?? null,
      p_sort_order: sortOrder ?? 0,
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

    return NextResponse.json({ data: data.data });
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

  try {
    const supabase = await createClient();
    const { id } = await params;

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
      p_auth_required: false,
      p_entry_point: null,
      p_tags: null,
      p_permissions: null,
      p_author: null,
      p_sort_order: 0,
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

    return NextResponse.json({ data: data.data, message: "MiniApp dinonaktifkan (soft delete)" });
  } catch (error) {
    console.error("Unexpected error in DELETE /api/admin/mini-apps/[id]:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}