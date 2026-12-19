import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { checkAdminStatus } from "@/lib/admin-auth";
import { recordAdminAuditLog } from "@/lib/admin-audit";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";
import { clearMiniAppsCache } from "@/mini-apps/dynamic-registry";
import { miniApps } from "@/mini-apps/registry";
import {
  buildRegistryHealth,
  planRegistrySync,
  type RegistryDbRow,
} from "@/mini-apps/registry-sync";
import validationReport from "@/mini-apps/generated/validation-report.generated.json";

export const dynamic = "force-dynamic";

const SYNC_RESOURCE_TYPE = "miniapp_registry";
const SYNC_ACTION = "SYNC_REGISTRY";

type ValidationError = { folder: string; slug: string | null; errors: string[] };

function readValidationErrors(): ValidationError[] {
  return Array.isArray(validationReport?.errors)
    ? (validationReport.errors as ValidationError[])
    : [];
}

async function loadDbRows() {
  // Admin session client (RLS admin policy) can read all rows, including disabled/deprecated.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mini_apps")
    .select(
      "id, slug, name, description, category, implementation_status, availability_status, version, icon, auth_required, entry_point, tags, permissions, author"
    )
    .order("sort_order", { ascending: true });

  if (error) {
    return { rows: [] as RegistryDbRow[], error };
  }
  return { rows: (data ?? []) as RegistryDbRow[], error: null };
}

async function loadLastSync(supabase: Awaited<ReturnType<typeof createClient>>) {
  try {
    const { data, error } = await supabase
      .from("admin_audit_logs")
      .select("created_at, after_data, admin_user_id")
      .eq("resource_type", SYNC_RESOURCE_TYPE)
      .eq("action", SYNC_ACTION)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      if (isSupabaseSchemaMissingError(error)) return null;
      return null;
    }
    return data ?? null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rateLimitResponse = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const { rows, error } = await loadDbRows();
    if (error) {
      console.error("Error loading mini_apps for health check:", error);
      return NextResponse.json({ error: "Gagal memuat status registry database" }, { status: 500 });
    }

    const validationErrors = readValidationErrors();
    const health = buildRegistryHealth(miniApps, rows, validationErrors);
    const supabase = await createClient();
    const lastSync = await loadLastSync(supabase);

    return NextResponse.json({
      management: {
        auth: "server-side admin session (is_admin RPC)",
        dbWrite: "server-only; browser never writes mini_apps directly",
        initialStatusForNewApps: "disabled (planned: coming-soon)",
        adminStatusPreserved: true,
        missingAppsPolicy: "mark missing_from_code, never auto-delete",
      },
      health,
      validationReport: {
        totalCandidates: validationReport?.totalCandidates ?? 0,
        valid: validationReport?.valid ?? [],
        errors: validationErrors,
      },
      lastSync: lastSync
        ? {
            createdAt: lastSync.created_at,
            adminUserId: lastSync.admin_user_id,
            summary: lastSync.after_data,
          }
        : null,
    });
  } catch (error) {
    console.error("Unexpected error in GET /api/admin/mini-apps/sync:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rateLimitResponse = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const { rows, error: loadError } = await loadDbRows();
    if (loadError) {
      console.error("Error loading mini_apps for sync:", loadError);
      return NextResponse.json({ error: "Gagal memuat data MiniApp dari database" }, { status: 500 });
    }

    const plan = planRegistrySync(miniApps, rows);

    // Server-only writer. Prefer service role when configured; otherwise the admin
    // session client is used, protected by the RLS admin policy on mini_apps.
    const writer = isSupabaseAdminConfigured() ? createAdminClient() : await createClient();

    let inserted = 0;
    const insertErrors: string[] = [];
    for (const payload of plan.inserts) {
      const { error } = await writer.from("mini_apps").insert(payload);
      if (error) {
        // Idempotent retry: if the slug/id already exists, treat as conflict, do not duplicate.
        insertErrors.push(`${payload.slug}: ${error.message}`);
      } else {
        inserted++;
      }
    }

    let updated = 0;
    const updateErrors: string[] = [];
    for (const update of plan.updates) {
      // Defensive: never allow availability_status in sync updates.
      delete (update.payload as Record<string, unknown>).availability_status;
      const { error } = await writer.from("mini_apps").update(update.payload).eq("id", update.id);
      if (error) {
        updateErrors.push(`${update.slug}: ${error.message}`);
      } else {
        updated++;
      }
    }

    const summary = {
      codeApps: miniApps.length,
      dbRows: rows.length,
      inserted,
      updated,
      unchanged: plan.unchanged.length,
      missingFromCode: plan.missingFromCode.length,
      errors: insertErrors.length + updateErrors.length,
      insertErrors,
      updateErrors,
      syncedAt: new Date().toISOString(),
    };

    const auditClient = await createClient();
    await recordAdminAuditLog(auditClient, {
      adminUserId: adminCheck.userId as string,
      action: SYNC_ACTION,
      resourceType: SYNC_RESOURCE_TYPE,
      resourceId: "registry",
      beforeData: { codeApps: miniApps.length, dbRows: rows.length },
      afterData: summary,
    });

    clearMiniAppsCache();

    if (insertErrors.length > 0 || updateErrors.length > 0) {
      return NextResponse.json(
        {
          error: "Sinkronisasi selesai dengan sebagian error",
          summary,
          plan: {
            inserts: plan.inserts.map((i) => i.slug),
            updates: plan.updates.map((u) => ({ slug: u.slug, changedFields: u.changedFields })),
            missingFromCode: plan.missingFromCode,
          },
        },
        { status: 207 }
      );
    }

    return NextResponse.json({
      data: summary,
      plan: {
        inserts: plan.inserts.map((i) => i.slug),
        updates: plan.updates.map((u) => ({ slug: u.slug, changedFields: u.changedFields })),
        unchanged: plan.unchanged,
        missingFromCode: plan.missingFromCode,
      },
    });
  } catch (error) {
    console.error("Unexpected error in POST /api/admin/mini-apps/sync:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
