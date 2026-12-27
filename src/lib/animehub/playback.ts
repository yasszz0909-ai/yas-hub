import { createAdminClient } from "@/lib/supabase/admin";

import { assertNoError, markEpisodeVerificationFailure } from "./db";
import { getOtakudesuAdapter } from "./source";
import { NoPlayableStreamError } from "./source-http";
import type { SourceEpisodeResolution } from "./types";

export type StreamRefreshResult =
  | { ok: true; stream: PlaybackStreamRow }
  | { ok: false; transient: boolean; message: string };

export interface PlaybackStreamRow {
  id: string;
  episode_id: string;
  server: string;
  quality: string;
  media_type: "mp4" | "hls";
  embed_url: string | null;
  media_url: string | null;
  headers: Record<string, string>;
  expires_at: string | null;
  verification_status: string;
  episode: {
    id: string;
    verification_status: string;
    source_url: string;
    anime: {
      id: string;
      publication_status: string;
    } | null;
  } | null;
}

export async function findPublicStream(streamId: string): Promise<PlaybackStreamRow | null> {
  const supabase = createAdminClient();
  const result = await supabase
    .from("anime_stream")
    .select(
      "id, episode_id, server, quality, media_type, embed_url, media_url, headers, expires_at, verification_status, episode:anime_episode(id, verification_status, source_url, anime:anime_id(id, publication_status))"
    )
    .eq("id", streamId)
    .maybeSingle();
  assertNoError(result.error, "gagal membaca stream untuk pemutar");

  const row = result.data as unknown as PlaybackStreamRow | null;
  if (!row) return null;
  if (row.verification_status !== "VERIFIED") return null;
  if (row.episode?.verification_status !== "VERIFIED") return null;
  if (row.episode.anime?.publication_status !== "PLAYABLE") return null;
  return row;
}

export function streamNeedsRefresh(row: PlaybackStreamRow): boolean {
  if (!row.media_url) return true;
  if (!row.expires_at) return false;
  return new Date(row.expires_at).getTime() <= Date.now() + 30_000;
}

async function saveResolution(
  stream: PlaybackStreamRow,
  resolution: SourceEpisodeResolution
): Promise<PlaybackStreamRow> {
  const supabase = createAdminClient();
  const timestamp = new Date().toISOString();
  const result = await supabase
    .from("anime_stream")
    .update({
      server: resolution.server,
      quality: resolution.quality,
      embed_url: resolution.embedUrl,
      media_url: resolution.mediaUrl,
      media_type: resolution.mediaType,
      headers: resolution.headers,
      expires_at: resolution.expiresAt,
      verification_status: "VERIFIED",
      verified_at: timestamp,
      last_checked_at: timestamp,
      last_error: null,
      updated_at: timestamp,
    })
    .eq("id", stream.id);
  assertNoError(result.error, "gagal memperbarui stream untuk pemutar");

  return {
    ...stream,
    server: resolution.server,
    quality: resolution.quality,
    embed_url: resolution.embedUrl,
    media_url: resolution.mediaUrl,
    media_type: resolution.mediaType,
    headers: resolution.headers,
    expires_at: resolution.expiresAt,
  };
}

export async function refreshPlaybackStream(
  stream: PlaybackStreamRow
): Promise<StreamRefreshResult> {
  const adapter = getOtakudesuAdapter();
  try {
    let resolution: SourceEpisodeResolution;
    if (stream.embed_url) {
      const resolved = await adapter.resolveStoredEmbed(stream.embed_url);
      resolution = {
        embedUrl: stream.embed_url,
        quality: stream.quality,
        server: stream.server,
        expiresAt: new Date(Date.now() + 45 * 60 * 1000).toISOString(),
        bytesVerified: 0,
        ...resolved,
      };
    } else {
      resolution = await adapter.resolveEpisodeStream(stream.episode?.source_url ?? "");
    }
    const updated = await saveResolution(stream, resolution);
    return { ok: true, stream: updated };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Resolusi ulang stream gagal";
    const definite = error instanceof NoPlayableStreamError;
    const supabase = createAdminClient();
    const timestamp = new Date().toISOString();

    if (definite) {
      await supabase
        .from("anime_stream")
        .update({
          verification_status: "FAILED",
          last_error: message.slice(0, 500),
          last_checked_at: timestamp,
          updated_at: timestamp,
        })
        .eq("id", stream.id);
      if (stream.episode) {
        await markEpisodeVerificationFailure(
          {
            id: stream.episode.id,
            anime_id: stream.episode.anime?.id ?? "",
          } as never,
          message,
          { definite: true }
        );
      }
    } else {
      await supabase
        .from("anime_stream")
        .update({
          last_error: message.slice(0, 500),
          last_checked_at: timestamp,
          updated_at: timestamp,
        })
        .eq("id", stream.id);
    }

    return { ok: false, transient: !definite, message };
  }
}
