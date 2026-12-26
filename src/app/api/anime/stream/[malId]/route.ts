import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { getYoutubeMappingByMalId } from "@/lib/anime/youtube";

export type StreamType = "youtube" | "fallback" | "unavailable";

export interface StreamResult {
  type: StreamType;
  channel?: string;
  playlistId?: string;
  videoId?: string;
  episodeNumber?: number;
  embedUrl?: string;
  message?: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { malId: string } }
) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const malId = Number(params.malId);

  if (!malId || malId <= 0) {
    return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
  }

  try {
    // Langkah 1: Cek pemetaan YouTube resmi (Lapisan 2)
    const youtubeResult = await getYoutubeMappingByMalId(malId);

    if (!youtubeResult.schemaReady) {
      return NextResponse.json(
        {
          data: null,
          schemaReady: false,
          message: "Tabel anime_youtube_mapping belum tersedia. Jalankan supabase/migrations/20261227_020_anime_hub.sql.",
        },
        { status: 200 }
      );
    }

    if (youtubeResult.data) {
      const mapping = youtubeResult.data;
      const embedUrl = mapping.playlistId
        ? `https://www.youtube.com/embed/videoseries?list=${mapping.playlistId}`
        : mapping.videoId
          ? `https://www.youtube.com/embed/${mapping.videoId}`
          : undefined;

      const result: StreamResult = {
        type: "youtube",
        channel: mapping.channel,
        playlistId: mapping.playlistId,
        videoId: mapping.videoId,
        episodeNumber: mapping.episodeNumber,
        embedUrl,
      };

      return NextResponse.json({
        data: result,
        schemaReady: youtubeResult.schemaReady,
      });
    }

    // Langkah 2: Belum ada pemetaan YouTube → akan ditangani oleh failover non-YouTube (Fase 4)
    // Untuk sekarang, kembalikan unavailable agar frontend tahu perlu mencoba sumber cadangan
    const result: StreamResult = {
      type: "unavailable",
      message: "Tidak tersedia di YouTube resmi. Mencoba sumber cadangan...",
    };

    return NextResponse.json({
      data: result,
      schemaReady: youtubeResult.schemaReady,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
