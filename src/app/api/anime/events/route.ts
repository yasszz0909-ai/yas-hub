import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const EVENT_TYPES = new Set([
  "catalog_view",
  "search",
  "detail_view",
  "play",
  "library_add",
  "library_update",
  "library_remove",
  "bookmark",
  "review_submit",
  "recommendation_impression",
]);

function toPositiveInt(value: unknown): number | null {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function sanitizeMetadata(value: unknown): Record<string, string | number | boolean> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, string | number | boolean> = {};
  for (const [key, entry] of Object.entries(value).slice(0, 12)) {
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(key)) continue;
    if (typeof entry === "string") {
      result[key] = entry.slice(0, 160);
    } else if (typeof entry === "number" && Number.isFinite(entry)) {
      result[key] = entry;
    } else if (typeof entry === "boolean") {
      result[key] = entry;
    }
  }
  return result;
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ accepted: false }, { status: 202 });
  }

  const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const parsed = await readSafeJsonBody<{
    eventType?: unknown;
    malId?: unknown;
    episode?: unknown;
    metadata?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const eventType =
    typeof parsed.data.eventType === "string" ? parsed.data.eventType : "";
  if (!EVENT_TYPES.has(eventType)) {
    return NextResponse.json({ error: "eventType tidak valid" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const metadata = sanitizeMetadata(parsed.data.metadata);
    if (JSON.stringify(metadata).length > 2000) {
      return NextResponse.json({ error: "Metadata terlalu besar" }, { status: 400 });
    }

    const { error } = await supabase.from("anime_event").insert({
      user_id: user?.id ?? null,
      event_type: eventType,
      mal_id: toPositiveInt(parsed.data.malId),
      episode: toPositiveInt(parsed.data.episode),
      source: null,
      metadata,
    });

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ accepted: false, schemaReady: false }, { status: 202 });
      }
      return NextResponse.json({ accepted: false }, { status: 202 });
    }

    return NextResponse.json({ accepted: true }, { status: 202 });
  } catch {
    return NextResponse.json({ accepted: false }, { status: 202 });
  }
}
