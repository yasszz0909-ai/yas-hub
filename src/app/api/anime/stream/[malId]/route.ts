import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import { getYoutubeMappingByMalId, getYoutubeEmbedUrl } from "@/lib/anime/youtube";
import { searchAnimeFallback, normalizeTitle } from "@/lib/anime/failover";

export type StreamType = "youtube" | "fallback" | "unavailable";

export interface StreamResult {
  type: StreamType;
  channel?: string;
  playlistId?: string;
  videoId?: string;
  episodeNumber?: number;
  embedUrl?: string;
  sourceId?: string;
  sourceTitle?: string;
  sourceSlug?: string;
  matchedViaNormalizedTitle?: boolean;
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
      const embedUrl = getYoutubeEmbedUrl(mapping.channel, mapping.playlistId, mapping.videoId);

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

    // Langkah 2: Tidak ada di YouTube resmi → failover non-YouTube (Lapisan 3)
    // Ambil judul dari query parameter untuk pencarian fallback
    const { searchParams } = new URL(request.url);
    const title = searchParams.get("title") || "";

    if (title) {
      const normalized = normalizeTitle(title);
      const fallback = await searchAnimeFallback(normalized);

      if (fallback) {
        const result: StreamResult = {
          type: "fallback",
          sourceId: fallback.source,
          sourceTitle: fallback.titleRomaji,
          matchedViaNormalizedTitle: fallback.matchedViaNormalizedTitle,
        };

        return NextResponse.json({
          data: result,
          schemaReady: true,
        });
      }
    }

    // Semua sumber gagal
    const result: StreamResult = {
      type: "unavailable",
      message: "Tidak tersedia di sumber mana pun",
    };

    return NextResponse.json({
      data: result,
      schemaReady: true,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
