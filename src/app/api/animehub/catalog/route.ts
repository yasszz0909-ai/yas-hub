import { NextRequest, NextResponse } from "next/server";

import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

import { listAnimeCatalog } from "@/lib/animehub/catalog";
import { triggerMaintenanceAfterResponse } from "@/lib/animehub/tick";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Katalog AnimeHub belum dikonfigurasi." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const params = request.nextUrl.searchParams;
    const page = Number.parseInt(params.get("page") ?? "1", 10);
    const limit = Number.parseInt(params.get("limit") ?? "24", 10);
    const requestedStatus = params.get("status");
    const status =
      requestedStatus === "ongoing" ||
      requestedStatus === "completed" ||
      requestedStatus === "coming-soon"
        ? requestedStatus
        : "all";

    const result = await listAnimeCatalog({
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 24,
      status,
      q: params.get("q") ?? "",
    });
    triggerMaintenanceAfterResponse();
    // Halaman katalog identik untuk semua pengunjung: cache di CDN sebentar
    // supaya tiap permintaan tidak memanggil origin (penyumbang transfer
    // origin yang membuat Vercel Hobby kena fair-use).
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Katalog AnimeHub belum dapat dimuat." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
