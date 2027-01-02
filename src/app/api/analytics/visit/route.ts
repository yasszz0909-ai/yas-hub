import { NextRequest, NextResponse } from "next/server";

import {
  isVisitStoreConfigured,
  normalizeVisitPath,
  recordVisit,
} from "@/lib/analytics/visits";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  if (!isVisitStoreConfigured()) {
    return NextResponse.json({ accepted: false, reason: "not_configured" });
  }

  let path = "/";
  try {
    const body = (await request.json()) as { path?: unknown };
    path = normalizeVisitPath(body?.path);
  } catch {
    return NextResponse.json({ accepted: false }, { status: 400 });
  }

  if (path.startsWith("/api/") || path.startsWith("/_next/")) {
    return NextResponse.json({ accepted: false, reason: "ignored" });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "0.0.0.0";
  const userAgent = request.headers.get("user-agent") ?? "";

  try {
    await recordVisit({ path, ip, userAgent });
    return NextResponse.json({ accepted: true });
  } catch {
    return NextResponse.json({ accepted: false }, { status: 202 });
  }
}
