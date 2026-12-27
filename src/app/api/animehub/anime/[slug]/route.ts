import { NextRequest, NextResponse } from "next/server";

import { getAnimeDetail } from "@/lib/animehub/catalog";
import { triggerMaintenanceAfterResponse } from "@/lib/animehub/tick";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "AnimeHub belum dikonfigurasi." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const { slug } = await params;
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      return NextResponse.json({ error: "Judul anime tidak valid." }, { status: 400 });
    }

    const detail = await getAnimeDetail(slug);
    if (!detail) {
      return NextResponse.json({ error: "Anime tidak ditemukan." }, { status: 404 });
    }

    triggerMaintenanceAfterResponse();
    return NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "Detail AnimeHub belum dapat dimuat." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
