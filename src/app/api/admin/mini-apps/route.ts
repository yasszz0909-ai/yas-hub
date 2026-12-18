import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { MINIAPP_CATEGORIES, IMPLEMENTATION_STATUSES, AVAILABILITY_STATUSES, MINIAPP_VERSION_REGEX } from "@/mini-apps/constants";
import { clearMiniAppsCache } from "@/mini-apps/dynamic-registry";

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createClient();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10))); // Max 100, min 1
    
    // Sanitize search input for PostgREST filter safety
    const rawSearch = searchParams.get("search") || "";
    const search = rawSearch.replace(/[%_\\,()]/g, "").slice(0, 100);
    
    const category = searchParams.get("category") || "";
    const implementationStatus = searchParams.get("implementationStatus") || "";
    const availabilityStatus = searchParams.get("availabilityStatus") || "";
    const sortBy = searchParams.get("sortBy") || "sort_order";
    const sortOrder = searchParams.get("sortOrder") || "asc";

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from("mini_apps")
      .select("*", { count: "exact" })
      .order(sortBy, { ascending: sortOrder === "asc" })
      .range(from, to);

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%,slug.ilike.%${search}%`);
    }
    if (category) {
      query = query.eq("category", category);
    }
    if (implementationStatus) {
      query = query.eq("implementation_status", implementationStatus);
    }
    if (availabilityStatus) {
      query = query.eq("availability_status", availabilityStatus);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Error fetching mini apps:", error);
      return NextResponse.json({ error: "Failed to fetch mini apps" }, { status: 500 });
    }

    return NextResponse.json({
      data: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
      filters: {
        categories: MINIAPP_CATEGORIES,
        implementationStatuses: IMPLEMENTATION_STATUSES,
        availabilityStatuses: AVAILABILITY_STATUSES,
      },
    });
  } catch (error) {
    console.error("Unexpected error in GET /api/admin/mini-apps:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createClient();
    const body = await request.json();

    const {
      id,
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

    // Validasi required fields
    const errors: string[] = [];

    if (!id || typeof id !== "string" || id.trim() === "") {
      errors.push("ID wajib diisi");
    }
    if (!slug || typeof slug !== "string" || slug.trim() === "") {
      errors.push("Slug wajib diisi");
    }
    if (!name || typeof name !== "string" || name.trim() === "") {
      errors.push("Nama wajib diisi");
    }
    if (!description || typeof description !== "string" || description.trim() === "") {
      errors.push("Deskripsi wajib diisi");
    }
    if (!category || !MINIAPP_CATEGORIES.includes(category)) {
      errors.push(`Kategori tidak valid. Harus salah satu: ${MINIAPP_CATEGORIES.join(", ")}`);
    }
    if (!implementationStatus || !IMPLEMENTATION_STATUSES.includes(implementationStatus)) {
      errors.push(`Status implementasi tidak valid. Harus salah satu: ${IMPLEMENTATION_STATUSES.join(", ")}`);
    }
    if (!availabilityStatus || !AVAILABILITY_STATUSES.includes(availabilityStatus)) {
      errors.push(`Status ketersediaan tidak valid. Harus salah satu: ${AVAILABILITY_STATUSES.join(", ")}`);
    }
    if (!version || typeof version !== "string" || !MINIAPP_VERSION_REGEX.test(version)) {
      errors.push("Version tidak valid. Gunakan format semver (contoh: 1.0.0)");
    }
    if (!icon || typeof icon !== "string" || icon.trim() === "") {
      errors.push("Icon wajib diisi");
    }

    // Validasi entryPoint untuk implemented
    if (implementationStatus === "implemented") {
      if (!entryPoint || typeof entryPoint !== "string" || entryPoint.trim() === "") {
        errors.push("Entry point wajib diisi untuk MiniApp implemented");
      }
    }
    // Validasi entryPoint kosong untuk planned
    if (implementationStatus === "planned" && entryPoint && entryPoint.trim() !== "") {
      errors.push("Entry point harus kosong untuk MiniApp planned");
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: "Validasi gagal", details: errors }, { status: 400 });
    }

    // Use atomic RPC function for CREATE
    const { data, error } = await supabase.rpc("mini_app_mutate", {
      p_action: "CREATE",
      p_id: id,
      p_slug: slug,
      p_name: name,
      p_description: description,
      p_category: category,
      p_implementation_status: implementationStatus,
      p_availability_status: availabilityStatus,
      p_version: version,
      p_icon: icon,
      p_auth_required: authRequired || false,
      p_entry_point: entryPoint || null,
      p_tags: tags || [],
      p_permissions: permissions || [],
      p_author: author || "Yas-Hub Team",
      p_sort_order: sortOrder || 0,
    });

    if (error) {
      console.error("Error creating mini app:", error);
      // Check for specific error messages
      if (error.message.includes("Slug already in use")) {
        return NextResponse.json({ error: "Slug sudah digunakan" }, { status: 409 });
      }
      if (error.message.includes("ID already in use")) {
        return NextResponse.json({ error: "ID sudah digunakan" }, { status: 409 });
      }
      if (error.message.includes("Entry point already in use")) {
        return NextResponse.json({ error: "Entry point sudah digunakan oleh MiniApp lain" }, { status: 409 });
      }
      return NextResponse.json({ error: "Gagal membuat MiniApp" }, { status: 500 });
    }

    // Invalidate cache after mutation
    clearMiniAppsCache();

    return NextResponse.json({ data: data.data }, { status: 201 });
  } catch (error) {
    console.error("Unexpected error in POST /api/admin/mini-apps:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}