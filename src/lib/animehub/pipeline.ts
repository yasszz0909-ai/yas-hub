import type { SourceSection } from "./adapter";
import { VERIFICATION_TIMEOUT_MS } from "./config";
import {
  countUnsyncedAnime,
  markAnimeDetailFailure,
  markEpisodeVerificationFailure,
  markEpisodeVerified,
  pickAnimeForDetail,
  pickEpisodeForVerification,
  storeAnimeDetail,
  storeDiscoveryItems,
  type AnimeRow,
} from "./db";
import { getOtakudesuAdapter } from "./source";
import { NoPlayableStreamError } from "./source-http";
import type { SourceEpisodeResolution } from "./types";

export interface DiscoveryResult {
  section: SourceSection;
  page: number;
  items: number;
  hasNextPage: boolean;
}

export interface SyncAnimeResult {
  animeId: string;
  slug: string;
  title: string;
  episodes: number;
}

export interface VerifyEpisodeResult {
  ok: boolean;
  episodeId: string;
  animeId: string;
  message: string;
  resolution?: SourceEpisodeResolution;
}

export async function discoverPage(
  section: SourceSection,
  page: number
): Promise<DiscoveryResult> {
  const adapter = getOtakudesuAdapter();
  const result = await adapter.discoverPage(section, page);
  const saved = await storeDiscoveryItems(result.items);
  return {
    section,
    page,
    items: saved,
    hasNextPage: result.hasNextPage && result.items.length > 0,
  };
}

export async function syncAnimeRow(row: AnimeRow): Promise<SyncAnimeResult> {
  const adapter = getOtakudesuAdapter();
  const detail = await adapter.fetchAnimeDetail(row.slug, row.source_status);
  const animeId = await storeAnimeDetail(detail);
  return {
    animeId,
    slug: detail.sourceId,
    title: detail.title,
    episodes: detail.episodes.length,
  };
}

export async function syncNextAnime(): Promise<SyncAnimeResult | null> {
  const row = await pickAnimeForDetail();
  if (!row) return null;
  try {
    return await syncAnimeRow(row);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sinkronisasi metadata gagal";
    await markAnimeDetailFailure(row.id, message);
    throw error;
  }
}

async function withVerificationTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Waktu verifikasi stream habis")),
          VERIFICATION_TIMEOUT_MS
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function verifyOneEpisode(options: {
  includeVerifiedDue?: boolean;
  animeId?: string;
} = {}): Promise<VerifyEpisodeResult | null> {
  const episode = await pickEpisodeForVerification(options);
  if (!episode) return null;

  const adapter = getOtakudesuAdapter();
  try {
    const resolution = await withVerificationTimeout(
      adapter.resolveEpisodeStream(episode.source_url)
    );
    await markEpisodeVerified(episode, {
      server: resolution.server,
      quality: resolution.quality,
      mediaType: resolution.mediaType,
      embedUrl: resolution.embedUrl,
      mediaUrl: resolution.mediaUrl,
      headers: resolution.headers,
      expiresAt: resolution.expiresAt,
    });
    return {
      ok: true,
      episodeId: episode.id,
      animeId: episode.anime_id,
      message: "Episode terverifikasi dan stream tersimpan.",
      resolution,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Verifikasi episode gagal";
    const definite = error instanceof NoPlayableStreamError;
    await markEpisodeVerificationFailure(episode, message, { definite });
    return {
      ok: false,
      episodeId: episode.id,
      animeId: episode.anime_id,
      message,
    };
  }
}

export async function unsyncedBacklog(): Promise<number> {
  return countUnsyncedAnime();
}
