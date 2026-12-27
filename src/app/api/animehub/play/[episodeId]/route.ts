import { NextRequest, NextResponse } from "next/server";

import { getPlaybackEpisode } from "@/lib/animehub/catalog";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteParams {
  params: Promise<{ episodeId: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "AnimeHub belum dikonfigurasi." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const { episodeId } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(episodeId)) {
      return NextResponse.json({ error: "Episode tidak valid." }, { status: 400 });
    }

    const playback = await getPlaybackEpisode(episodeId);
    if (!playback) {
      return NextResponse.json(
        { error: "Episode belum lolos verifikasi." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (playback.streams.length === 0) {
      return NextResponse.json(
        { error: "Stream episode belum tersedia." },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(playback, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "Pemutar AnimeHub belum dapat dimuat." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
