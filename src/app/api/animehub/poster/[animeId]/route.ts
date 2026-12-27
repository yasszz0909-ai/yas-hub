import { NextRequest, NextResponse } from "next/server";

import { getVisiblePoster } from "@/lib/animehub/catalog";
import { OTAKUDESU_ALLOWED_IMAGE_HOSTS, OTAKUDESU_BASE_URL } from "@/lib/animehub/config";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteParams {
  params: Promise<{ animeId: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  if (!isSupabaseAdminConfigured()) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const { animeId } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(animeId)) {
      return new NextResponse(null, { status: 404 });
    }

    const posterUrl = await getVisiblePoster(animeId);
    if (!posterUrl) return new NextResponse(null, { status: 404 });

    let url: URL;
    try {
      url = new URL(posterUrl);
    } catch {
      return new NextResponse(null, { status: 404 });
    }
    if (url.protocol !== "https:" || !OTAKUDESU_ALLOWED_IMAGE_HOSTS.has(url.hostname)) {
      return new NextResponse(null, { status: 404 });
    }

    const upstream = await fetch(url, {
      headers: {
        Referer: `${OTAKUDESU_BASE_URL}/`,
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      redirect: "follow",
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(20_000),
    });
    const contentType = upstream.headers.get("content-type") ?? "";
    if (!upstream.ok || !contentType.startsWith("image/")) {
      return new NextResponse(null, { status: 404 });
    }

    const body = await upstream.arrayBuffer();
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
