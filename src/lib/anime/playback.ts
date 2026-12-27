/**
 * Fungsi resolusi pemutar AnimeHub.
 * Urutan: YouTube resmi (pemetaan per mal_id + episode) -> Sumber Cadangan
 * non-YouTube (failover) -> tidak tersedia.
 */

import { getCatalogDetailFromCache } from "./catalog";
import { getAnimeReader } from "./db-writer";
import { getEpisodeFromSource, resolveAnimeStream } from "./failover";
import { ANIME_STREAMING_SOURCES } from "./sources.config";
import {
  getYoutubeEmbedUrl,
  getYoutubeMappingForEpisode,
  type YoutubeChannelId,
} from "./youtube";

export type PlaybackType = "official" | "fallback" | "unavailable";

export interface PlaybackResult {
  malId: number;
  episode: number;
  type: PlaybackType;
  embedUrl?: string;
  channel?: YoutubeChannelId;
  playlistId?: string;
  videoId?: string;
  totalEpisodes?: number;
  sourceId?: string;
  sourceTitle?: string;
  matchScore?: number;
  message?: string;
}

/**
 * Resolve sumber video untuk satu episode.
 */
export async function resolvePlayback(
  malId: number,
  episode: number
): Promise<{ data: PlaybackResult; schemaReady: boolean }> {
  const catalog = await getCatalogDetailFromCache(malId);
  const totalEpisodes = catalog.data?.episodes;

  // Lapisan 2: YouTube resmi
  const youtube = await getYoutubeMappingForEpisode(malId, episode);
  if (youtube.data) {
    const mapping = youtube.data;
    const embedUrl = getYoutubeEmbedUrl(
      mapping.channel,
      mapping.playlistId,
      mapping.videoId,
      mapping.videoId ? undefined : episode
    );

    if (embedUrl) {
      return {
        data: {
          malId,
          episode,
          type: "official",
          embedUrl,
          channel: mapping.channel,
          playlistId: mapping.playlistId,
          videoId: mapping.videoId,
          totalEpisodes,
        },
        schemaReady: youtube.schemaReady,
      };
    }
  }

  // Lapisan 3: Sumber Cadangan non-YouTube (failover)
  const title =
    catalog.data?.titleRomaji || catalog.data?.titleEnglish || catalog.data?.titleIndonesian || "";
  if (title) {
    try {
      const resolved = await resolveAnimeStream({
        malId,
        title,
        episodeNumber: episode,
      });
      if (resolved.status === "resolved" && resolved.stream) {
        const source = ANIME_STREAMING_SOURCES.find(
          (item) => item.id === resolved.stream!.sourceId
        );
        if (source) {
          const episodeData = await getEpisodeFromSource(
            source,
            resolved.stream.sourceSlug,
            episode
          );
          if (episodeData.embedUrl) {
            return {
              data: {
                malId,
                episode,
                type: "fallback",
                embedUrl: episodeData.embedUrl,
                totalEpisodes,
                sourceId: resolved.stream.sourceId,
                sourceTitle: resolved.stream.sourceTitle,
                matchScore: resolved.stream.matchScore,
              },
              schemaReady: youtube.schemaReady,
            };
          }
        }
      }
    } catch {
      // Lanjut ke status tidak tersedia.
    }
  }

  return {
    data: {
      malId,
      episode,
      type: "unavailable",
      totalEpisodes,
      message: "Episode ini belum tersedia di YouTube resmi maupun Sumber Cadangan.",
    },
    schemaReady: youtube.schemaReady,
  };
}

/**
 * Apakah judul punya minimal satu sumber terverifikasi (status = resolved)?
 * Badge "Bisa Ditonton" hanya boleh memakai nilai ini.
 */
export async function hasVerifiedPlayback(malId: number): Promise<boolean> {
  const reader = await getAnimeReader();
  if (!reader) return false;

  try {
    const streaming = await reader
      .from("anime_streaming_source_mapping")
      .select("id")
      .eq("mal_id", malId)
      .eq("status", "resolved")
      .limit(1);
    if (!streaming.error && (streaming.data?.length ?? 0) > 0) return true;
  } catch {
    // Lanjut cek YouTube.
  }

  try {
    let youtube = await reader
      .from("anime_youtube_mapping")
      .select("id")
      .eq("mal_id", malId)
      .eq("status", "resolved")
      .limit(1);
    if (youtube.error) {
      // Kolom status belum ada (sebelum migrasi 023): pakai is_official = true.
      youtube = await reader
        .from("anime_youtube_mapping")
        .select("id")
        .eq("mal_id", malId)
        .eq("is_official", true)
        .limit(1);
    }
    if (!youtube.error && (youtube.data?.length ?? 0) > 0) return true;
  } catch {
    // Tidak ada data terverifikasi.
  }

  return false;
}
