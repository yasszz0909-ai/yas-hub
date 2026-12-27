/**
 * Sinkronisasi mapping YouTube resmi (Muse Indonesia, Ani-One Indonesia).
 * Hemat kuota: channels.list (1 unit) -> playlistItems.list uploads (1 unit/halaman).
 * TIDAK memakai search.list (100 unit).
 * Upsert ke anime_youtube_mapping lewat getAnimeDbWriter().
 */

import { isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { getAnimeDbWriter } from "./db-writer";
import {
  extractEpisodeNumber,
  extractVideoBaseTitle,
  scoreTitleMatch,
  TITLE_MATCH_THRESHOLD,
} from "./title-match";
import {
  YOUTUBE_CHANNELS,
  isOfficialYoutubeChannel,
  type OfficialYoutubeChannelId,
} from "./youtube-channels.config";

export const YOUTUBE_SYNC_PAGE_SIZE = 50;
export const YOUTUBE_SYNC_MAX_PAGES_PER_CALL = 2;
export const YOUTUBE_SYNC_HARD_MAX_PAGES = 5;
export const YOUTUBE_SEARCH_QUOTA_COST = 100;
const YOUTUBE_API_TIMEOUT_MS = 8000;

export interface YoutubeVideoEntry {
  videoId: string;
  title: string;
  publishedAt?: string;
}

export interface CatalogCandidate {
  malId: number;
  catalogId?: string;
  title: string;
}

export interface YoutubeCatalogMatch {
  malId: number;
  catalogId?: string;
  episodeNumber: number;
  matchScore: number;
  matchedTitle: string;
}

export interface YoutubeSyncInput {
  channel?: string;
  pageToken?: string | null;
  maxPages?: number;
  catalog?: CatalogCandidate[];
}

export interface YoutubeSyncResult {
  ok: boolean;
  error?: string;
  channel?: OfficialYoutubeChannelId;
  scanned: number;
  matched: number;
  skipped: number;
  pagesProcessed: number;
  nextPageToken: string | null;
  quotaUnitsEstimated: number;
}

interface YoutubeApiResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      publishedAt?: string;
      resourceId?: { videoId?: string };
    };
    contentDetails?: {
      videoId?: string;
      relatedPlaylists?: { uploads?: string };
    };
  }>;
  nextPageToken?: string;
}

async function youtubeApi<T>(
  endpoint: string,
  params: Record<string, string>
): Promise<T> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    throw new Error("YOUTUBE_API_KEY belum dikonfigurasi");
  }
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }
  url.searchParams.set("key", key);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), YOUTUBE_API_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`YouTube API error ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const uploadsPlaylistCache = new Map<string, string>();

/**
 * Ambil playlist unggahan (uploads) milik kanal. 1 unit kuota.
 */
export async function getUploadsPlaylistId(channelId: string): Promise<string> {
  const cached = uploadsPlaylistCache.get(channelId);
  if (cached) return cached;

  const json = await youtubeApi<YoutubeApiResponse>("channels", {
    part: "contentDetails",
    id: channelId,
  });
  const uploads = json.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) {
    throw new Error("Playlist unggahan kanal tidak ditemukan");
  }
  uploadsPlaylistCache.set(channelId, uploads);
  return uploads;
}

/**
 * Ambil satu halaman item playlist unggahan. 1 unit kuota.
 */
export async function fetchUploadsPage(
  playlistId: string,
  pageToken?: string | null
): Promise<{ videos: YoutubeVideoEntry[]; nextPageToken: string | null }> {
  const params: Record<string, string> = {
    part: "snippet,contentDetails",
    playlistId,
    maxResults: String(YOUTUBE_SYNC_PAGE_SIZE),
  };
  if (pageToken) params.pageToken = pageToken;

  const json = await youtubeApi<YoutubeApiResponse>("playlistItems", params);
  const videos: YoutubeVideoEntry[] = [];
  for (const item of json.items ?? []) {
    const videoId = item.contentDetails?.videoId ?? item.snippet?.resourceId?.videoId;
    const title = item.snippet?.title ?? "";
    if (videoId && title) {
      videos.push({
        videoId,
        title,
        publishedAt: item.snippet?.publishedAt,
      });
    }
  }
  return { videos, nextPageToken: json.nextPageToken ?? null };
}

/**
 * Cocokkan satu judul video YouTube ke kandidat katalog (fungsi murni).
 * Mengembalikan null bila skor < 0.7 atau ada dua judul berbeda yang ambigu.
 */
export function matchYoutubeVideoToCatalog(
  videoTitle: string,
  catalog: CatalogCandidate[]
): YoutubeCatalogMatch | null {
  if (!videoTitle || catalog.length === 0) return null;

  const episodeNumber = extractEpisodeNumber(videoTitle) ?? 0;
  const baseTitle = extractVideoBaseTitle(videoTitle) || videoTitle;

  const bestByMal = new Map<number, { malId: number; catalogId?: string; title: string; score: number }>();
  for (const candidate of catalog) {
    const score = scoreTitleMatch(baseTitle, candidate.title);
    const current = bestByMal.get(candidate.malId);
    if (!current || score > current.score) {
      bestByMal.set(candidate.malId, {
        malId: candidate.malId,
        catalogId: candidate.catalogId,
        title: candidate.title,
        score,
      });
    }
  }

  const sorted = [...bestByMal.values()].sort((a, b) => b.score - a.score);
  const top = sorted[0];
  if (!top || top.score < TITLE_MATCH_THRESHOLD) return null;

  const second = sorted[1];
  if (
    second &&
    second.score >= TITLE_MATCH_THRESHOLD &&
    top.score - second.score < 0.05
  ) {
    return null; // ambigu → dilewati, ditandai untuk ditinjau admin
  }

  return {
    malId: top.malId,
    catalogId: top.catalogId,
    episodeNumber: Math.max(0, episodeNumber),
    matchScore: top.score,
    matchedTitle: top.title,
  };
}

async function loadCatalogCandidates(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>
): Promise<CatalogCandidate[]> {
  const candidates: CatalogCandidate[] = [];
  const pageSize = 1000;
  for (let from = 0; from < 20000; from += pageSize) {
    const { data, error } = await writer
      .from("anime_hub_catalog")
      .select("id, mal_id, title_romaji, title_english")
      .order("mal_id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) {
      throw new Error(`Gagal membaca katalog: ${error.message}`);
    }
    const rows = (data ?? []) as Array<{
      id: string;
      mal_id: number;
      title_romaji: string;
      title_english: string | null;
    }>;
    for (const row of rows) {
      if (row.title_romaji) {
        candidates.push({ malId: row.mal_id, catalogId: row.id, title: row.title_romaji });
      }
      if (row.title_english) {
        candidates.push({ malId: row.mal_id, catalogId: row.id, title: row.title_english });
      }
    }
    if (rows.length < pageSize) break;
  }
  return candidates;
}

interface MappingRow {
  catalog_id: string | null;
  mal_id: number;
  channel: OfficialYoutubeChannelId;
  playlist_id: string | null;
  video_id: string;
  episode_number: number;
  is_official: boolean;
  verified_at: string;
  status?: string;
  match_score?: number;
  video_title?: string;
  channel_id?: string;
  published_at?: string | null;
}

async function upsertYoutubeMappings(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  rows: MappingRow[]
): Promise<void> {
  if (rows.length === 0) return;
  const chunkSize = 200;

  const writeChunks = async (stripExtra: boolean) => {
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize).map((row) => {
        if (!stripExtra) return row;
        const { status: _status, match_score: _score, video_title: _title, channel_id: _cid, published_at: _pub, ...base } = row;
        return base;
      });
      const { error } = await writer
        .from("anime_youtube_mapping")
        .upsert(chunk, { onConflict: "mal_id,channel,episode_number" });
      if (error) {
        if (error.code === "PGRST204" && !stripExtra) {
          await writeChunks(true);
          return;
        }
        throw new Error(`Gagal upsert mapping YouTube: ${error.message}`);
      }
    }
  };

  await writeChunks(false);
}

async function saveSkippedCandidate(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  channel: OfficialYoutubeChannelId,
  video: YoutubeVideoEntry,
  reason: string
): Promise<void> {
  try {
    await writer.from("anime_youtube_sync_candidate").upsert(
      {
        channel,
        video_id: video.videoId,
        video_title: video.title,
        reason,
        reviewed: false,
        created_at: new Date().toISOString(),
      },
      { onConflict: "channel,video_id" }
    );
  } catch {
    // Tabel opsional (migrasi 023); kegagalan tidak memblokir sinkronisasi.
  }
}

/**
 * Jalankan sinkronisasi satu batch halaman unggahan untuk satu kanal.
 */
export async function syncYoutubeBatch(
  input: YoutubeSyncInput = {}
): Promise<YoutubeSyncResult> {
  const channel = input.channel ?? "muse_id";
  const empty: YoutubeSyncResult = {
    ok: false,
    scanned: 0,
    matched: 0,
    skipped: 0,
    pagesProcessed: 0,
    nextPageToken: null,
    quotaUnitsEstimated: 0,
  };

  if (!isOfficialYoutubeChannel(channel)) {
    return { ...empty, error: "Kanal tidak dikenal. Hanya muse_id atau ani_one_id." };
  }
  if (!process.env.YOUTUBE_API_KEY) {
    return { ...empty, channel, error: "YOUTUBE_API_KEY belum dikonfigurasi" };
  }
  const writer = getAnimeDbWriter();
  if (!writer) {
    return { ...empty, channel, error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi" };
  }

  const maxPages = Math.max(
    1,
    Math.min(input.maxPages ?? YOUTUBE_SYNC_MAX_PAGES_PER_CALL, YOUTUBE_SYNC_HARD_MAX_PAGES)
  );
  const channelConfig = YOUTUBE_CHANNELS[channel];
  let quotaUnits = 0;

  try {
    const catalog = input.catalog ?? (await loadCatalogCandidates(writer));
    const playlistId = await getUploadsPlaylistId(channelConfig.channelId);
    quotaUnits += 1; // channels.list

    const rowsByKey = new Map<string, MappingRow>();
    const skipped: YoutubeVideoEntry[] = [];
    let pageToken: string | null = input.pageToken ?? null;
    let pagesProcessed = 0;
    let scanned = 0;
    const now = new Date().toISOString();

    for (let page = 0; page < maxPages; page += 1) {
      const { videos, nextPageToken } = await fetchUploadsPage(playlistId, pageToken);
      quotaUnits += 1; // playlistItems.list
      pagesProcessed += 1;
      scanned += videos.length;

      for (const video of videos) {
        const match = matchYoutubeVideoToCatalog(video.title, catalog);
        if (!match) {
          skipped.push(video);
          continue;
        }
        const key = `${match.malId}:${channel}:${match.episodeNumber}`;
        rowsByKey.set(key, {
          catalog_id: match.catalogId ?? null,
          mal_id: match.malId,
          channel,
          playlist_id: null,
          video_id: video.videoId,
          episode_number: match.episodeNumber,
          is_official: true,
          verified_at: now,
          status: "resolved",
          match_score: match.matchScore,
          video_title: video.title,
          channel_id: channelConfig.channelId,
          published_at: video.publishedAt ?? null,
        });
      }

      pageToken = nextPageToken;
      if (!pageToken) break;
    }

    const rows = [...rowsByKey.values()];
    await upsertYoutubeMappings(writer, rows);

    for (const video of skipped.slice(0, 50)) {
      await saveSkippedCandidate(writer, channel, video, "no_confident_match");
    }

    return {
      ok: true,
      channel,
      scanned,
      matched: rows.length,
      skipped: skipped.length,
      pagesProcessed,
      nextPageToken: pageToken,
      quotaUnitsEstimated: quotaUnits,
    };
  } catch (error) {
    return {
      ...empty,
      channel,
      scanned: empty.scanned,
      pagesProcessed: 0,
      quotaUnitsEstimated: quotaUnits,
      error: error instanceof Error ? error.message : "Sinkronisasi YouTube gagal",
    };
  }
}

/**
 * Statistik jumlah mapping YouTube per kanal (status resolved).
 */
export async function getYoutubeMappingStats(): Promise<{
  schemaReady: boolean;
  perChannel: Record<string, number>;
  total: number;
}> {
  const writer = getAnimeDbWriter();
  const perChannel: Record<string, number> = { muse_id: 0, ani_one_id: 0 };
  if (!writer) return { schemaReady: false, perChannel, total: 0 };

  let total = 0;
  for (const channel of Object.keys(YOUTUBE_CHANNELS)) {
    const { count, error } = await writer
      .from("anime_youtube_mapping")
      .select("*", { count: "exact", head: true })
      .eq("channel", channel)
      .eq("is_official", true);
    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return { schemaReady: false, perChannel, total: 0 };
      }
      continue;
    }
    perChannel[channel] = count ?? 0;
    total += count ?? 0;
  }
  return { schemaReady: true, perChannel, total };
}
