import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";

const ALLOWED_EVENTS = [
  "app_open",
  "app_install",
  "app_uninstall",
  "app_favorite",
  "app_unfavorite",
  "app_error",
] as const;

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ accepted: false, reason: "not_configured" }, { status: 202 });
  }

  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const parsed = await readSafeJsonBody<{
    miniAppId?: unknown;
    eventType?: unknown;
  }>(request, 2048);
  if (!parsed.ok) return parsed.response;

  const miniAppId =
    typeof parsed.data.miniAppId === "string"
      ? parsed.data.miniAppId.trim()
      : "";
  const eventType =
    typeof parsed.data.eventType === "string"
      ? parsed.data.eventType.trim()
      : "";

  if (!miniAppId || miniAppId.length > 120 || !/^[a-z0-9-]+$/.test(miniAppId)) {
    return NextResponse.json({ error: "miniAppId tidak valid" }, { status: 400 });
  }
  if (!(ALLOWED_EVENTS as readonly string[]).includes(eventType)) {
    return NextResponse.json({ error: "eventType tidak diizinkan" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("mini_app_events").insert({
      mini_app_id: miniAppId,
      event_type: eventType,
      user_id: user?.id ?? null,
    });

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { accepted: false, reason: "schema_not_ready" },
          { status: 202 }
        );
      }
      return NextResponse.json({ accepted: false }, { status: 202 });
    }

    return NextResponse.json({ accepted: true }, { status: 201 });
  } catch {
    return NextResponse.json({ accepted: false }, { status: 202 });
  }
}
