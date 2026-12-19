import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT, getRateLimitBackendName } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  const supabaseConfigured = isSupabaseConfigured();
  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
  const serviceRoleConfigured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const sentryConfigured = Boolean(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN);

  let dbReachable: boolean | null = null;
  let errorLogs: Array<Record<string, unknown>> = [];
  let errorLogsReady = false;
  let pendingSubmissions: number | null = null;
  let pendingDevelopers: number | null = null;
  let queuedStoryCleanups: number | null = null;

  if (supabaseConfigured) {
    try {
      const supabase = await createClient();
      const ping = await supabase
        .from("mini_apps")
        .select("id", { count: "exact", head: true });
      dbReachable = !ping.error || isSupabaseSchemaMissingError(ping.error);

      const errRes = await supabase
        .from("app_error_logs")
        .select("id, severity, source, message, route, created_at")
        .order("created_at", { ascending: false })
        .limit(30);
      if (!errRes.error) {
        errorLogsReady = true;
        errorLogs = (errRes.data ?? []) as Array<Record<string, unknown>>;
      }

      const subRes = await supabase
        .from("mini_app_submissions")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "under_review"]);
      if (!subRes.error) pendingSubmissions = subRes.count ?? 0;

      const devRes = await supabase
        .from("developer_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("verification_status", "pending");
      if (!devRes.error) pendingDevelopers = devRes.count ?? 0;

      const storyRes = await supabase
        .from("yas_stories")
        .select("id", { count: "exact", head: true })
        .in("cleanup_status", ["queued", "failed"]);
      if (!storyRes.error) queuedStoryCleanups = storyRes.count ?? 0;
    } catch {
      dbReachable = false;
    }
  }

  return NextResponse.json({
    runtime: {
      supabaseConfigured,
      dbReachable,
      serviceRoleConfigured,
      cloudinaryConfigured,
      sentryConfigured,
      rateLimitBackend: getRateLimitBackendName(),
    },
    queues: {
      pendingSubmissions,
      pendingDevelopers,
      queuedStoryCleanups,
    },
    errorLogs: {
      schemaReady: errorLogsReady,
      items: errorLogs,
    },
    checkedAt: new Date().toISOString(),
  });
}
