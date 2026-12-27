/**
 * Fungsi pemetaan YouTube resmi AnimeHub.
 * Mengambil data pemetaan mal_id → channel YouTube / playlist / video dari database.
 */

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { isSupabaseSchemaMissingError } from "@/lib/api-utils";

export type YoutubeChannelId = "muse_id" | "ani_one_id";

export interface YoutubeMapping {
  malId: number;
  channel: YoutubeChannelId;
  playlistId?: string;
  videoId?: string;
  episodeNumber?: number;
  isOfficial: boolean;
  verifiedAt: string;
}

/**
 * Ambil pemetaan YouTube untuk suatu mal_id dari database.
 * Mengembalikan mapping pertama yang ditemukan (dengan prioritas channel).
 */
export async function getYoutubeMappingByMalId(
  malId: number
): Promise<{ data: YoutubeMapping | null; schemaReady: boolean }> {
  if (!isSupabaseConfigured()) {
    return { data: null, schemaReady: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("anime_youtube_mapping")
    .select("mal_id, channel, playlist_id, video_id, episode_number, is_official, verified_at")
    .eq("mal_id", malId)
    .order("channel", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return { data: null, schemaReady: false };
    }
    return { data: null, schemaReady: true };
  }

  if (!data) {
    return { data: null, schemaReady: true };
  }

  return {
    data: {
      malId: data.mal_id,
      channel: data.channel as YoutubeChannelId,
      playlistId: data.playlist_id,
      videoId: data.video_id,
      episodeNumber: data.episode_number,
      isOfficial: data.is_official ?? true,
      verifiedAt: data.verified_at,
    },
    schemaReady: true,
  };
}

/**
 * Ambil pemetaan YouTube yang cocok untuk satu episode.
 * Prioritas: video untuk episode itu, lalu playlist tanpa nomor episode.
 */
export async function getYoutubeMappingForEpisode(
  malId: number,
  episodeNumber: number
): Promise<{ data: YoutubeMapping | null; schemaReady: boolean }> {
  if (!isSupabaseConfigured()) {
    return { data: null, schemaReady: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("anime_youtube_mapping")
    .select("mal_id, channel, playlist_id, video_id, episode_number, is_official, verified_at")
    .eq("mal_id", malId)
    .order("channel", { ascending: true });

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return { data: null, schemaReady: false };
    }
    return { data: null, schemaReady: true };
  }

  const mappings: YoutubeMapping[] = (data ?? []).map((row) => ({
    malId: row.mal_id,
    channel: row.channel as YoutubeChannelId,
    playlistId: row.playlist_id,
    videoId: row.video_id,
    episodeNumber: row.episode_number,
    isOfficial: row.is_official ?? true,
    verifiedAt: row.verified_at,
  }));

  const exact = mappings.find(
    (m) => m.episodeNumber === episodeNumber && (m.videoId || m.playlistId)
  );
  if (exact) {
    return { data: exact, schemaReady: true };
  }

  const playlist = mappings.find(
    (m) => m.playlistId && (m.episodeNumber === null || m.episodeNumber === undefined)
  );
  if (playlist) {
    return { data: playlist, schemaReady: true };
  }

  return { data: null, schemaReady: true };
}

/**
 * Ambil semua pemetaan YouTube untuk daftar mal_id (batch).
 * Berguna untuk halaman daftar anime yang ingin menunjukkan badge "Tersedia di YouTube".
 */
export async function getYoutubeMappingsBatch(
  malIds: number[]
): Promise<{ data: Record<number, YoutubeMapping[]>; schemaReady: boolean }> {
  if (!isSupabaseConfigured() || malIds.length === 0) {
    return { data: {}, schemaReady: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("anime_youtube_mapping")
    .select("mal_id, channel, playlist_id, video_id, episode_number, is_official, verified_at")
    .in("mal_id", malIds);

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return { data: {}, schemaReady: false };
    }
    return { data: {}, schemaReady: true };
  }

  const result: Record<number, YoutubeMapping[]> = {};
  for (const row of data ?? []) {
    const mapping: YoutubeMapping = {
      malId: row.mal_id,
      channel: row.channel as YoutubeChannelId,
      playlistId: row.playlist_id,
      videoId: row.video_id,
      episodeNumber: row.episode_number,
      isOfficial: row.is_official ?? true,
      verifiedAt: row.verified_at,
    };
    if (!result[row.mal_id]) {
      result[row.mal_id] = [];
    }
    result[row.mal_id].push(mapping);
  }

  return { data: result, schemaReady: true };
}

/**
 * Cek apakah suatu anime memiliki pemetaan YouTube resmi.
 */
export async function hasYoutubeMapping(malId: number): Promise<{
  available: boolean;
  schemaReady: boolean;
}> {
  const result = await getYoutubeMappingByMalId(malId);
  return {
    available: result.data !== null,
    schemaReady: result.schemaReady,
  };
}

/**
 * Format URL embed YouTube dari playlist ID atau video ID.
 */
export function getYoutubeEmbedUrl(
  channel: YoutubeChannelId,
  playlistId?: string,
  videoId?: string,
  episodeNumber?: number
): string {
  if (videoId) {
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;
  }
  if (playlistId) {
    const params = new URLSearchParams({ list: playlistId });
    if (episodeNumber && episodeNumber > 1) {
      params.set("index", String(episodeNumber));
    }
    return `https://www.youtube-nocookie.com/embed/videoseries?${params.toString()}`;
  }
  return "";
}
