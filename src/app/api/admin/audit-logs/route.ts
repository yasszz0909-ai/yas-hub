import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import {
  enforceRateLimit,
  escapeCsvCell,
  isSupabaseSchemaMissingError,
  redactSensitiveFields,
} from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";

const ALLOWED_SORT_COLUMNS = [
  "created_at",
  "action",
  "resource_type",
  "resource_id",
] as const;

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
    const format = (searchParams.get("format") || "").toLowerCase();
    const isExport = format === "csv" || format === "json";
    const limit = isExport
      ? 1000
      : Number.isFinite(parsedLimit)
        ? Math.min(100, Math.max(1, parsedLimit))
        : 20;

    const rawSearch = searchParams.get("search") || "";
    const search = rawSearch.replace(/[%_\\,()]/g, "").slice(0, 100);

    const action = (searchParams.get("action") || "").slice(0, 64);
    const resourceType = (searchParams.get("resourceType") || "").slice(0, 64);
    const resourceId = (searchParams.get("resourceId") || "").slice(0, 128);
    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";

    const rawSortBy = searchParams.get("sortBy") || "created_at";
    const sortBy = (ALLOWED_SORT_COLUMNS as readonly string[]).includes(rawSortBy)
      ? rawSortBy
      : "created_at";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

    const from = isExport ? 0 : (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from("admin_audit_logs")
      .select("*", { count: "exact" })
      .order(sortBy, { ascending: sortOrder === "asc" })
      .range(from, to);

    if (search) {
      query = query.or(
        `resource_id.ilike.%${search}%,action.ilike.%${search}%,resource_type.ilike.%${search}%`
      );
    }
    if (action) {
      query = query.eq("action", action);
    }
    if (resourceType) {
      query = query.eq("resource_type", resourceType);
    }
    if (resourceId) {
      query = query.ilike("resource_id", `%${resourceId.replace(/[%_\\,()]/g, "")}%`);
    }
    if (dateFrom && !Number.isNaN(Date.parse(dateFrom))) {
      query = query.gte("created_at", new Date(dateFrom).toISOString());
    }
    if (dateTo && !Number.isNaN(Date.parse(dateTo))) {
      const endDate = new Date(dateTo);
      if (dateTo.length === 10) {
        endDate.setUTCHours(23, 59, 59, 999);
      }
      query = query.lte("created_at", endDate.toISOString());
    }

    const { data, error, count } = await query;

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          data: [],
          pagination: { page: 1, limit, total: 0, totalPages: 0 },
          filters: { actions: [], resourceTypes: [] },
          warning: "Tabel admin_audit_logs belum tersedia di database.",
        });
      }
      console.error("Error fetching audit logs:", error);
      return NextResponse.json({ error: "Failed to fetch audit logs" }, { status: 500 });
    }

    const safeRows = (data || []).map((row) => ({
      ...row,
      before_data: redactSensitiveFields(row.before_data),
      after_data: redactSensitiveFields(row.after_data),
    }));

    if (format === "csv") {
      const header = [
        "id",
        "created_at",
        "admin_user_id",
        "action",
        "resource_type",
        "resource_id",
        "before_data",
        "after_data",
      ].join(",");
      const lines = safeRows.map((row) =>
        [
          row.id,
          row.created_at,
          row.admin_user_id,
          row.action,
          row.resource_type,
          row.resource_id,
          row.before_data,
          row.after_data,
        ]
          .map(escapeCsvCell)
          .join(",")
      );
      return new NextResponse([header, ...lines].join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="yashub-audit-logs-${new Date().toISOString().slice(0, 10)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (format === "json") {
      return new NextResponse(
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            total: safeRows.length,
            data: safeRows,
          },
          null,
          2
        ),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Disposition": `attachment; filename="yashub-audit-logs-${new Date().toISOString().slice(0, 10)}.json"`,
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const { data: actionsData } = await supabase
      .from("admin_audit_logs")
      .select("action")
      .order("action");

    const { data: resourceTypesData } = await supabase
      .from("admin_audit_logs")
      .select("resource_type")
      .order("resource_type");

    const uniqueActions = [...new Set(actionsData?.map((a) => a.action) || [])];
    const uniqueResourceTypes = [
      ...new Set(resourceTypesData?.map((r) => r.resource_type) || []),
    ];

    return NextResponse.json({
      data: safeRows,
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