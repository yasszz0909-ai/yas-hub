import { NextRequest, NextResponse } from "next/server";

import {
  EsLoaderError,
  detectPlatform,
  resolveMedia,
} from "@/lib/esloader/resolve";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 12;
const buckets = new Map<string, { count: number; resetAt: number }>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > MAX_REQUESTS;
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (rateLimited(ip)) {
    return NextResponse.json(
      {
        error: "Terlalu banyak permintaan. Coba lagi dalam satu menit.",
        code: "rate_limited",
      },
      { status: 429 },
    );
  }

  let body: { url?: unknown };
  try {
    body = (await request.json()) as { url?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid.", code: "bad_request" },
      { status: 400 },
    );
  }

  const url = typeof body.url === "string" ? body.url.trim() : "";
  if (!url || url.length > 2048) {
    return NextResponse.json(
      { error: "Tautan tidak boleh kosong.", code: "bad_request" },
      { status: 400 },
    );
  }

  const platform = detectPlatform(url);
  if (!platform) {
    return NextResponse.json(
      {
        error: "Hanya tautan TikTok dan Instagram yang didukung saat ini.",
        code: "unsupported_url",
      },
      { status: 400 },
    );
  }

  try {
    const media = await resolveMedia(url);
    return NextResponse.json({ media });
  } catch (error) {
    if (error instanceof EsLoaderError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    console.error("esloader resolve failed", error);
    return NextResponse.json(
      {
        error: "Gagal mengambil metadata dari tautan ini. Coba lagi nanti.",
        code: "resolve_error",
      },
      { status: 502 },
    );
  }
}
