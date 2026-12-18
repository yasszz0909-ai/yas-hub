import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { MINIAPP_CATEGORIES, IMPLEMENTATION_STATUSES, AVAILABILITY_STATUSES, MINIAPP_VERSION_REGEX } from "@/mini-apps/constants";
import { clearMiniAppsCache } from "@/mini-apps/dynamic-registry";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

const ALLOWED_SORT_COLUMNS = [
  "sort_order",
  "name",
  "category",
  "availability_status",
  "implementation_status",
  "created_at",
  "updated_at",
] as const;

const KEBAB_CASE_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const parsedPage = parseInt(searchParams.get("page") || "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const parsedLimit = parseInt(searchParams.get("limit") || "20", 10);
    const limit = Number.isFinite(parsedLimit)
      ? Math.min(100, Math.max(1, parsedLimit))
      : 20;
    
    // Sanitize search input for PostgREST filter safety
    const rawSearch = searchParams.get("search") || "";
    const search = rawSearch.replace(/[%_\\,()]/g, "").slice(0, 100);
    
    const category = searchParams.get("category") || "";
    const implementationStatus = searchParams.get("implementationStatus") || "";
    const availabilityStatus = searchParams.get("availabilityStatus") || "";
    const rawSortBy = searchParams.get("sortBy") || "sort_order";
    const sortBy = (ALLOWED_SORT_COLUMNS as readonly string[]).includes(rawSortBy)
      ? rawSortBy
      : "sort_order";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";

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

    if (!id || typeof id !== "string" || id.trim() === "" || id.trim().length > 64 || !KEBAB_CASE_REGEX.test(id.trim())) {
      errors.push("ID wajib berupa format kebab-case (maks 64 karakter)");
    }
    if (!slug || typeof slug !== "string" || slug.trim() === "" || slug.trim().length > 64 || !KEBAB_CASE_REGEX.test(slug.trim())) {
      errors.push("Slug wajib berupa format kebab-case (maks 64 karakter)");
    }
    if (!name || typeof name !== "string" || name.trim() === "" || name.trim().length > 120) {
      errors.push("Nama wajib diisi (maks 120 karakter)");
    }
    if (!description || typeof description !== "string" || description.trim() === "" || description.trim().length > 1000) {
      errors.push("Deskripsi wajib diisi (maks 1000 karakter)");
    }
    if (!category || typeof category !== "string" || !MINIAPP_CATEGORIES.includes(category)) {
      errors.push(`Kategori tidak valid. Harus salah satu: ${MINIAPP_CATEGORIES.join(", ")}`);
    }
    if (!implementationStatus || typeof implementationStatus !== "string" || !IMPLEMENTATION_STATUSES.includes(implementationStatus)) {
      errors.push(`Status implementasi tidak valid. Harus salah satu: ${IMPLEMENTATION_STATUSES.join(", ")}`);
    }
    if (!availabilityStatus || typeof availabilityStatus !== "string" || !AVAILABILITY_STATUSES.includes(availabilityStatus)) {
      errors.push(`Status ketersediaan tidak valid. Harus salah satu: ${AVAILABILITY_STATUSES.join(", ")}`);
    }
    if (!version || typeof version !== "string" || !MINIAPP_VERSION_REGEX.test(version.trim())) {
      errors.push("Version tidak valid. Gunakan format semver (contoh: 1.0.0)");
    }
    if (!icon || typeof icon !== "string" || icon.trim() === "" || icon.trim().length > 32) {
      errors.push("Icon wajib diisi (maks 32 karakter)");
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
    if (author !== undefined && (typeof author !== "string" || author.trim().length > 120)) {
      errors.push("Author maksimal 120 karakter");
    }
    if (sortOrder !== undefined && (typeof sortOrder !== "number" || !Number.isInteger(sortOrder))) {
      errors.push("sortOrder harus berupa bilangan bulat");
    }

    // Validasi entryPoint untuk implemented
    if (implementationStatus === "implemented") {
      if (!entryPoint || typeof entryPoint !== "string" || entryPoint.trim() === "" || entryPoint.trim().length > 120) {
        errors.push("Entry point wajib diisi untuk MiniApp implemented (maks 120 karakter)");
      }
    }
    // Validasi entryPoint kosong untuk planned
    if (implementationStatus === "planned" && typeof entryPoint === "string" && entryPoint.trim() !== "") {
      errors.push("Entry point harus kosong untuk MiniApp planned");
    } else if (implementationStatus === "planned" && entryPoint !== undefined && entryPoint !== null && typeof entryPoint !== "string") {
      errors.push("Entry point harus kosong untuk MiniApp planned");
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: "Validasi gagal", details: errors }, { status: 400 });
    }

    const normalizedId = (id as string).trim();
    const normalizedSlug = (slug as string).trim();
    const normalizedName = (name as string).trim();
    const normalizedDescription = (description as string).trim();
    const normalizedVersion = (version as string).trim();
    const normalizedIcon = (icon as string).trim();
    const normalizedEntryPoint =
      implementationStatus === "planned"
        ? null
        : typeof entryPoint === "string" && entryPoint.trim() !== ""
          ? entryPoint.trim()
          : null;
    const normalizedTags = Array.isArray(tags) ? tags.map((t) => t.trim()).filter(Boolean) : [];
    const normalizedPermissions = Array.isArray(permissions) ? permissions.map((p) => p.trim()).filter(Boolean) : [];
    const normalizedAuthor = typeof author === "string" && author.trim() !== "" ? author.trim() : "Yas-Hub Team";

    // Use atomic RPC function for CREATE
    const { data, error } = await supabase.rpc("mini_app_mutate", {
      p_action: "CREATE",
      p_id: normalizedId,
      p_slug: normalizedSlug,
      p_name: normalizedName,
      p_description: normalizedDescription,
      p_category: category,
      p_implementation_status: implementationStatus,
      p_availability_status: availabilityStatus,
      p_version: normalizedVersion,
      p_icon: normalizedIcon,
      p_auth_required: typeof authRequired === "boolean" ? authRequired : false,
      p_entry_point: normalizedEntryPoint,
      p_tags: normalizedTags,
      p_permissions: normalizedPermissions,
      p_author: normalizedAuthor,
      p_sort_order: typeof sortOrder === "number" ? sortOrder : 0,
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

    return NextResponse.json({ data: data?.data ?? data }, { status: 201 });
  } catch (error) {
    console.error("Unexpected error in POST /api/admin/mini-apps:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}