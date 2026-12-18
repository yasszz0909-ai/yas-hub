import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAdminStatus } from "@/lib/admin-auth";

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
    
    const action = searchParams.get("action") || "";
    const resourceType = searchParams.get("resourceType") || "";
    // Remove adminUserId filter to prevent querying other admins' logs
    const sortBy = searchParams.get("sortBy") || "created_at";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from("admin_audit_logs")
      .select("*", { count: "exact" })
      .order(sortBy, { ascending: sortOrder === "asc" })
      .range(from, to);

    if (search) {
      query = query.or(`resource_id.ilike.%${search}%,action.ilike.%${search}%,resource_type.ilike.%${search}%`);
    }
    if (action) {
      query = query.eq("action", action);
    }
    if (resourceType) {
      query = query.eq("resource_type", resourceType);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Error fetching audit logs:", error);
      return NextResponse.json({ error: "Failed to fetch audit logs" }, { status: 500 });
    }

    // Get unique actions and resource types for filter dropdowns
    const { data: actionsData } = await supabase
      .from("admin_audit_logs")
      .select("action")
      .order("action");

    const { data: resourceTypesData } = await supabase
      .from("admin_audit_logs")
      .select("resource_type")
      .order("resource_type");

    const uniqueActions = [...new Set(actionsData?.map((a) => a.action) || [])];
    const uniqueResourceTypes = [...new Set(resourceTypesData?.map((r) => r.resource_type) || [])];

    return NextResponse.json({
      data: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
      filters: {
        actions: uniqueActions,
        resourceTypes: uniqueResourceTypes,
      },
    });
  } catch (error) {
    console.error("Unexpected error in GET /api/admin/audit-logs:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}