import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANALYTICS_RATE_LIMIT } from "@/lib/rate-limit";
import {
  getYoutubeEmbedUrl,
  getYoutubeMappingByMalId,
  getYoutubeMappingForEpisode,
} from "@/lib/anime/youtube";
import {
  getEpisodeFromSource,
  resolveAnimeStream,
  SERIES_EPISODE_SENTINEL,
} from "@/lib/anime/failover";
import { ANIME_STREAMING_SOURCES } from "@/lib/anime/sources.config";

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
  matchScore?: number;
  matchedViaNormalizedTitle?: boolean;
  message?: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ malId: string }> }
) {
  const rateLimited = await enforceRateLimit(request, ANALYTICS_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const { malId } = await params;
  const id = Number(malId);

  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const episodeParam = Number(searchParams.get("episode") ?? "0");
    const episodeNumber =
      Number.isInteger(episodeParam) && episodeParam > 0
        ? episodeParam
        : SERIES_EPISODE_SENTINEL;
    const title = searchParams.get("title")?.trim() || "";

    // Lapisan 2: YouTube resmi
    const youtube =
      episodeNumber > 0
        ? await getYoutubeMappingForEpisode(id, episodeNumber)
        : await getYoutubeMappingByMalId(id);

    if (youtube.data) {
      const mapping = youtube.data;
      const embedUrl = getYoutubeEmbedUrl(
        mapping.channel,
        mapping.playlistId,
        mapping.videoId,
        mapping.videoId ? undefined : episodeNumber || undefined
      );
      const result: StreamResult = {
        type: "youtube",
        channel: mapping.channel,
        playlistId: mapping.playlistId,
        videoId: mapping.videoId,
        episodeNumber: mapping.episodeNumber ?? (episodeNumber || undefined),
        embedUrl,
      };
      return NextResponse.json({ data: result, schemaReady: youtube.schemaReady });
    }

    // Lapisan 3: Sumber Cadangan non-YouTube
    if (title) {
      const resolved = await resolveAnimeStream({
        malId: id,
        title,
        episodeNumber,
      });

      if (resolved.status === "resolved" && resolved.stream) {
        const source = ANIME_STREAMING_SOURCES.find(
          (item) => item.id === resolved.stream!.sourceId
        );
        let embedUrl: string | undefined;
        if (source) {
          const episodeData = await getEpisodeFromSource(
            source,
            resolved.stream.sourceSlug,
            episodeNumber
          );
          embedUrl = episodeData.embedUrl ?? undefined;
        }
        const result: StreamResult = {
          type: "fallback",
          sourceId: resolved.stream.sourceId,
          sourceTitle: resolved.stream.sourceTitle,
          sourceSlug: resolved.stream.sourceSlug,
          episodeNumber: resolved.stream.episodeNumber,
          matchScore: resolved.stream.matchScore,
          matchedViaNormalizedTitle: resolved.stream.matchedViaNormalizedTitle,
          embedUrl,
        };
        return NextResponse.json({ data: result, schemaReady: true });
      }

      if (resolved.status === "ambiguous") {
        const result: StreamResult = {
          type: "unavailable",
          matchScore: resolved.matchScore,
          message: "Judul ini ambigu di sumber cadangan dan sedang ditinjau admin.",
        };
        return NextResponse.json({ data: result, schemaReady: true });
      }
    }

    const result: StreamResult = {
      type: "unavailable",
      message: "Tidak tersedia di sumber mana pun",
    };
    return NextResponse.json({ data: result, schemaReady: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
