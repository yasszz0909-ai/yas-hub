import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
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

  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const parsedDays = parseInt(searchParams.get("days") || "30", 10);
    const days =
      Number.isFinite(parsedDays) && parsedDays >= 1
        ? Math.min(365, parsedDays)
        : 30;
    const sinceIso = new Date(
      Date.now() - days * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data, error } = await supabase
      .from("mini_app_events")
      .select("mini_app_id, event_type, created_at")
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(5000);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          schemaReady: false,
          days,
          totalEvents: 0,
          byEventType: {},
          topApps: [],
        });
      }
      return NextResponse.json(
        { error: "Gagal memuat analitik" },
        { status: 500 }
      );
    }

    const byEventType: Record<string, number> = {};
    const appOpens: Record<string, number> = {};

    for (const row of data ?? []) {
      const eventType = String(row.event_type);
      const appId = String(row.mini_app_id);
      byEventType[eventType] = (byEventType[eventType] ?? 0) + 1;
      if (eventType === "app_open") {
        appOpens[appId] = (appOpens[appId] ?? 0) + 1;
      }
    }

    const topApps = Object.entries(appOpens)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([miniAppId, opens]) => ({ miniAppId, opens }));

    return NextResponse.json({
      schemaReady: true,
      days,
      totalEvents: data?.length ?? 0,
      byEventType,
      topApps,
    });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}
