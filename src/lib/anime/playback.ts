/**
 * Fungsi resolusi pemutar AnimeHub.
 * Urutan: YouTube resmi (pemetaan per mal_id + episode) -> Sumber Cadangan
 * non-YouTube (failover) -> tidak tersedia.
 */

import { getCatalogDetailFromCache } from "./catalog";
import { getAnimeReader } from "./db-writer";
import {
  getEpisodeFromSource,
  getStreamingMappingsByMalId,
  markStreamingMappingUnavailable,
  resolveAnimeStream,
  type AnimeStreamingSourceId,
} from "./failover";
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
    const tried = new Set<AnimeStreamingSourceId>();
    const buildResult = (
      stream: { sourceId: AnimeStreamingSourceId; sourceTitle: string; matchScore?: number },
      embedUrl: string
    ): { data: PlaybackResult; schemaReady: boolean } => ({
      data: {
        malId,
        episode,
        type: "fallback",
        embedUrl,
        totalEpisodes,
        sourceId: stream.sourceId,
        sourceTitle: stream.sourceTitle,
        matchScore: stream.matchScore,
      },
      schemaReady: youtube.schemaReady,
    });

    try {
      // Coba semua mapping positif yang tersimpan, bukan hanya skor tertinggi.
      // Dengan begitu satu URL episode yang sudah usang tidak mematikan judul.
      const mappings = await getStreamingMappingsByMalId(malId, episode);
      const resolvedMappings = mappings
        .filter((row) => row.status === "resolved" && row.sourceSlug)
        .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

      for (const mapping of resolvedMappings) {
        if (tried.has(mapping.sourceId)) continue;
        const source = ANIME_STREAMING_SOURCES.find(
          (item) => item.id === mapping.sourceId
        );
        if (!source) continue;
        tried.add(mapping.sourceId);

        const episodeData = await getEpisodeFromSource(
          source,
          mapping.sourceSlug,
          episode
        );
        if (episodeData.embedUrl) {
          return buildResult(
            {
              sourceId: mapping.sourceId,
              sourceTitle: mapping.sourceTitle,
              matchScore: mapping.matchScore ?? undefined,
            },
            episodeData.embedUrl
          );
        }
        await markStreamingMappingUnavailable(
          malId,
          episode,
          mapping.sourceId,
          `episode_${episodeData.outcome}`
        );
      }

      // Bila semua mapping positif gagal, lanjut ke failover live dengan
      // mengecualikan sumber yang sudah dicoba. Maksimal dua percobaan live
      // agar waktu respons API tetap wajar.
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const resolved = await resolveAnimeStream({
          malId,
          title,
          episodeNumber: episode,
          forceLive: true,
          excludeSourceIds: Array.from(tried),
        });
        if (resolved.status !== "resolved" || !resolved.stream) break;

        const stream = resolved.stream;
        if (tried.has(stream.sourceId)) {
          tried.add(stream.sourceId);
          continue;
        }
        const source = ANIME_STREAMING_SOURCES.find(
          (item) => item.id === stream.sourceId
        );
        if (!source) {
          tried.add(stream.sourceId);
          continue;
        }
        tried.add(stream.sourceId);

        const episodeData = await getEpisodeFromSource(
          source,
          stream.sourceSlug,
          episode
        );
        if (episodeData.embedUrl) {
          return buildResult(stream, episodeData.embedUrl);
        }
        await markStreamingMappingUnavailable(
          malId,
          episode,
          stream.sourceId,
          `episode_${episodeData.outcome}`
        );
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
