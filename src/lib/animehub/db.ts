import { createAdminClient } from "@/lib/supabase/admin";

import {
  DETAIL_REFRESH_MS,
  DETAIL_RETRY_MS,
  SOURCE_OK_AFTER_COMPLETED_MS,
  SOURCE_OK_AFTER_MS,
} from "./config";
import { decidePublication } from "./publication";
import type {
  PublicationDecision,
  PublicationStatus,
  SourceAnimeDetail,
  SourceAnimeListItem,
  SourceStatus,
  VerificationStatus,
} from "./types";

export interface AnimeRow {
  id: string;
  slug: string;
  title: string;
  alternative_title: string | null;
  synopsis: string | null;
  poster_url: string | null;
  type: string | null;
  year: number | null;
  source_status: SourceStatus;
  total_episodes: number | null;
  publication_status: PublicationStatus;
  primary_source: string;
  primary_source_id: string;
  genres: string[];
  metadata_verified_at: string | null;
  first_published_at: string | null;
  last_detail_sync_at: string | null;
  next_detail_sync_at: string | null;
  last_error: string | null;
}

export interface EpisodeRow {
  id: string;
  anime_id: string;
  kind: "regular" | "special";
  number: number;
  title: string | null;
  source: string;
  source_episode_id: string;
  source_url: string;
  aired_at: string | null;
  verification_status: VerificationStatus;
  verified_at: string | null;
  next_verification_at: string | null;
  last_error: string | null;
}

export interface EpisodeWithAnime extends EpisodeRow {
  anime: {
    id: string;
    source_status: SourceStatus;
    publication_status: PublicationStatus;
  } | null;
}

function nowIso(): string {
  return new Date().toISOString();
}

function chunks<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

export function assertNoError(error: { message?: string } | null, context: string): void {
  if (error) {
    throw new Error(`${context}: ${error.message ?? "kesalahan database"}`);
  }
}

function nextVerificationAt(status: SourceStatus): string {
  const delay = status === "COMPLETED" ? SOURCE_OK_AFTER_COMPLETED_MS : SOURCE_OK_AFTER_MS;
  return new Date(Date.now() + delay).toISOString();
}

export interface SyncStateRow {
  source: string;
  cursor: Record<string, unknown>;
  lease_owner: string | null;
  lease_until: string | null;
  next_run_at: string;
  backoff_until: string | null;
  last_run_at: string | null;
  last_error: string | null;
  requests_this_run: number;
}

export async function acquireSyncLease(
  source: string,
  owner: string,
  leaseMs: number
): Promise<SyncStateRow | null> {
  const supabase = createAdminClient();
  const now = new Date();
  const nowText = now.toISOString();
  const leaseUntil = new Date(now.getTime() + leaseMs).toISOString();

  const result = await supabase
    .from("anime_sync_state")
    .update({
      lease_owner: owner,
      lease_until: leaseUntil,
      requests_this_run: 0,
      updated_at: nowText,
    })
    .eq("source", source)
    .lte("next_run_at", nowText)
    .or(`lease_until.is.null,lease_until.lt.${nowText}`)
    .or(`backoff_until.is.null,backoff_until.lte.${nowText}`)
    .select("source, cursor, lease_owner, lease_until, next_run_at, backoff_until, last_run_at, last_error, requests_this_run")
    .maybeSingle();
  assertNoError(result.error, "gagal mengambil lease sinkronisasi");
  return (result.data as SyncStateRow | null) ?? null;
}

export async function renewSyncLease(
  source: string,
  owner: string,
  leaseMs: number
): Promise<boolean> {
  const supabase = createAdminClient();
  const timestamp = new Date().toISOString();
  const result = await supabase
    .from("anime_sync_state")
    .update({
      lease_until: new Date(Date.now() + leaseMs).toISOString(),
      updated_at: timestamp,
    })
    .eq("source", source)
    .eq("lease_owner", owner)
    .select("source")
    .maybeSingle();
  assertNoError(result.error, "gagal memperpanjang lease sinkronisasi");
  return Boolean(result.data);
}

export async function releaseSyncLease(
  source: string,
  owner: string,
  updates: {
    cursor?: Record<string, unknown>;
    nextRunAt: string;
    backoffUntil: string | null;
    lastError: string | null;
  }
): Promise<void> {
  const supabase = createAdminClient();
  const nowText = nowIso();
  const result = await supabase
    .from("anime_sync_state")
    .update({
      lease_owner: null,
      lease_until: null,
      cursor: updates.cursor,
      next_run_at: updates.nextRunAt,
      backoff_until: updates.backoffUntil,
      last_run_at: nowText,
      last_error: updates.lastError,
      updated_at: nowText,
    })
    .eq("source", source)
    .eq("lease_owner", owner);
  assertNoError(result.error, "gagal melepas lease sinkronisasi");
}

export async function startSyncRun(
  source: string,
  triggerKind: string
): Promise<number> {
  const supabase = createAdminClient();
  const result = await supabase
    .from("anime_sync_run")
    .insert({ source, trigger_kind: triggerKind })
    .select("id")
    .single();
  assertNoError(result.error, "gagal memulai catatan sinkronisasi");
  return (result.data as { id: number }).id;
}

export async function finishSyncRun(
  id: number,
  stats: {
    processed: number;
    published: number;
    failed: number;
    detail: Record<string, unknown>;
  }
): Promise<void> {
  const supabase = createAdminClient();
  const result = await supabase
    .from("anime_sync_run")
    .update({
      finished_at: nowIso(),
      processed: stats.processed,
      published: stats.published,
      failed: stats.failed,
      detail: stats.detail,
    })
    .eq("id", id);
  assertNoError(result.error, "gagal menutup catatan sinkronisasi");
}

export async function storeDiscoveryItems(items: SourceAnimeListItem[]): Promise<number> {
  if (items.length === 0) return 0;
  const supabase = createAdminClient();

  const uniqueItems = Array.from(new Map(items.map((item) => [item.sourceId, item])).values());
  const animeRows = uniqueItems.map((item) => ({
    slug: item.sourceId,
    title: item.title,
    poster_url: item.posterUrl,
    source_status: item.sourceStatus,
    publication_status: "HIDDEN",
    primary_source: item.source,
    primary_source_id: item.sourceId,
    subtitle_language: "id",
  }));

  const insertResult = await supabase
    .from("anime")
    .upsert(animeRows, { onConflict: "slug", ignoreDuplicates: true });
  assertNoError(insertResult.error, "gagal menyimpan kandidat anime");

  const slugs = uniqueItems.map((item) => item.sourceId);
  const selectResult = await supabase
    .from("anime")
    .select("id, slug, primary_source_id")
    .in("slug", slugs);
  assertNoError(selectResult.error, "gagal membaca kandidat anime");

  const idBySourceId = new Map<string, string>();
  for (const row of (selectResult.data ?? []) as { id: string; primary_source_id: string }[]) {
    idBySourceId.set(row.primary_source_id, row.id);
  }

  const sourceRows = uniqueItems
    .map((item) => {
      const animeId = idBySourceId.get(item.sourceId);
      if (!animeId) return null;
      return {
        anime_id: animeId,
        source: item.source,
        source_id: item.sourceId,
        source_url: item.sourceUrl,
        is_primary: true,
        last_seen_at: nowIso(),
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  for (const batch of chunks(sourceRows, 200)) {
    const sourceResult = await supabase
      .from("anime_source")
      .upsert(batch, { onConflict: "source,source_id" });
    assertNoError(sourceResult.error, "gagal menyimpan tautan sumber");
  }

  return uniqueItems.length;
}

async function markRemovedEpisodes(animeId: string, keptSourceIds: Set<string>): Promise<void> {
  const supabase = createAdminClient();
  const result = await supabase
    .from("anime_episode")
    .select("id, source_episode_id, verification_status")
    .eq("anime_id", animeId);
  assertNoError(result.error, "gagal membaca episode lama");

  for (const episode of (result.data ?? []) as {
    id: string;
    source_episode_id: string;
    verification_status: VerificationStatus;
  }[]) {
    if (keptSourceIds.has(episode.source_episode_id)) continue;
    if (episode.verification_status === "FAILED") continue;
    const update = await supabase
      .from("anime_episode")
      .update({
        verification_status: "FAILED",
        last_error: "Episode tidak lagi ada di daftar sumber",
        next_verification_at: null,
        updated_at: nowIso(),
      })
      .eq("id", episode.id);
    assertNoError(update.error, "gagal menandai episode yang hilang");
  }
}

export async function storeAnimeDetail(detail: SourceAnimeDetail): Promise<string> {
  const supabase = createAdminClient();
  const timestamp = nowIso();
  const metadataVerified =
    Boolean(detail.title) &&
    Boolean(detail.posterUrl) &&
    Boolean(detail.synopsis) &&
    Boolean(detail.type) &&
    detail.sourceStatus !== "UPCOMING";

  const animeResult = await supabase
    .from("anime")
    .upsert(
      {
        slug: detail.sourceId,
        title: detail.title,
        alternative_title: detail.alternativeTitle,
        synopsis: detail.synopsis || null,
        poster_url: detail.posterUrl,
        type: detail.type,
        year: detail.year,
        source_status: detail.sourceStatus,
        total_episodes: detail.totalEpisodes,
        primary_source: detail.source,
        primary_source_id: detail.sourceId,
        subtitle_language: "id",
        genres: detail.genres,
        metadata_verified_at: metadataVerified ? timestamp : null,
        content_updated_at: timestamp,
        last_detail_sync_at: timestamp,
        next_detail_sync_at: new Date(Date.now() + DETAIL_REFRESH_MS).toISOString(),
        last_error: null,
        updated_at: timestamp,
      },
      { onConflict: "primary_source,primary_source_id" }
    )
    .select("id")
    .single();
  assertNoError(animeResult.error, "gagal menyimpan metadata anime");
  const animeId = (animeResult.data as { id: string }).id;

  const sourceResult = await supabase
    .from("anime_source")
    .upsert(
      {
        anime_id: animeId,
        source: detail.source,
        source_id: detail.sourceId,
        source_url: detail.sourceUrl,
        is_primary: true,
        last_seen_at: timestamp,
        updated_at: timestamp,
      },
      { onConflict: "source,source_id" }
    );
  assertNoError(sourceResult.error, "gagal menyimpan sumber anime");

  const episodeRows = detail.episodes.map((episode) => ({
    anime_id: animeId,
    kind: episode.kind,
    number: episode.number,
    title: episode.title,
    source: detail.source,
    source_episode_id: episode.sourceId,
    source_url: episode.sourceUrl,
    aired_at: episode.airedAt,
  }));

  for (const batch of chunks(episodeRows, 200)) {
    const episodeResult = await supabase
      .from("anime_episode")
      .upsert(batch, { onConflict: "source,source_episode_id" });
    assertNoError(episodeResult.error, "gagal menyimpan episode");
  }

  await markRemovedEpisodes(
    animeId,
    new Set(detail.episodes.map((episode) => episode.sourceId))
  );
  await recomputePublication(animeId);
  return animeId;
}

export async function recomputePublication(animeId: string): Promise<PublicationDecision | null> {
  const supabase = createAdminClient();
  const animeResult = await supabase
    .from("anime")
    .select(
      "id, title, poster_url, synopsis, type, source_status, total_episodes, first_published_at"
    )
    .eq("id", animeId)
    .single();
  assertNoError(animeResult.error, "gagal membaca anime untuk publikasi");
  if (!animeResult.data) return null;

  const anime = animeResult.data as {
    id: string;
    title: string;
    poster_url: string | null;
    synopsis: string | null;
    type: string | null;
    source_status: SourceStatus;
    total_episodes: number | null;
    first_published_at: string | null;
  };

  const episodesResult = await supabase
    .from("anime_episode")
    .select("number, kind, verification_status")
    .eq("anime_id", animeId);
  assertNoError(episodesResult.error, "gagal membaca episode untuk publikasi");

  const decision = decidePublication({
    sourceStatus: anime.source_status,
    title: anime.title,
    posterUrl: anime.poster_url,
    synopsis: anime.synopsis,
    type: anime.type,
    totalEpisodes: anime.total_episodes,
    episodes: (
      (episodesResult.data ?? []) as {
        number: number | string;
        kind: "regular" | "special";
        verification_status: VerificationStatus;
      }[]
    ).map((episode) => ({
      number: Number(episode.number),
      kind: episode.kind,
      verificationStatus: episode.verification_status,
    })),
  });

  const isPublic = decision.status === "PLAYABLE" || decision.status === "COMING_SOON";
  const updateResult = await supabase
    .from("anime")
    .update({
      publication_status: decision.status,
      last_error: isPublic ? null : decision.reason,
      first_published_at:
        isPublic && !anime.first_published_at ? nowIso() : anime.first_published_at,
      updated_at: nowIso(),
    })
    .eq("id", animeId);
  assertNoError(updateResult.error, "gagal memperbarui status publikasi");

  return decision;
}

export async function countUnsyncedAnime(): Promise<number> {
  const supabase = createAdminClient();
  const result = await supabase
    .from("anime")
    .select("id", { count: "exact", head: true })
    .is("last_detail_sync_at", null);
  assertNoError(result.error, "gagal menghitung kandidat anime");
  return result.count ?? 0;
}

export async function pickAnimeForDetail(): Promise<AnimeRow | null> {
  const supabase = createAdminClient();
  const unsynced = await supabase
    .from("anime")
    .select(
      "id, slug, title, alternative_title, synopsis, poster_url, type, year, source_status, total_episodes, publication_status, primary_source, primary_source_id, genres, metadata_verified_at, first_published_at, last_detail_sync_at, next_detail_sync_at, last_error"
    )
    .is("last_detail_sync_at", null)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  assertNoError(unsynced.error, "gagal memilih anime baru");
  if (unsynced.data) return unsynced.data as AnimeRow;

  const now = new Date().toISOString();
  const due = await supabase
    .from("anime")
    .select(
      "id, slug, title, alternative_title, synopsis, poster_url, type, year, source_status, total_episodes, publication_status, primary_source, primary_source_id, genres, metadata_verified_at, first_published_at, last_detail_sync_at, next_detail_sync_at, last_error"
    )
    .lte("next_detail_sync_at", now)
    .order("next_detail_sync_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  assertNoError(due.error, "gagal memilih anime untuk sinkronisasi ulang");
  return (due.data as AnimeRow | null) ?? null;
}

export async function markAnimeDetailFailure(
  animeId: string,
  message: string
): Promise<void> {
  const supabase = createAdminClient();
  const timestamp = new Date().toISOString();
  const result = await supabase
    .from("anime")
    .update({
      last_detail_sync_at: timestamp,
      next_detail_sync_at: new Date(Date.now() + DETAIL_RETRY_MS).toISOString(),
      last_error: message.slice(0, 500),
      updated_at: timestamp,
    })
    .eq("id", animeId);
  assertNoError(result.error, "gagal mencatat kegagalan metadata anime");
}

export async function pickEpisodeForVerification(options: {
  includeVerifiedDue?: boolean;
  animeId?: string;
} = {}): Promise<EpisodeWithAnime | null> {
  const supabase = createAdminClient();
  const statuses = options.includeVerifiedDue
    ? ["PENDING", "FAILED", "VERIFIED"]
    : ["PENDING", "FAILED"];

  let query = supabase
    .from("anime_episode")
    .select(
      "id, anime_id, kind, number, title, source, source_episode_id, source_url, aired_at, verification_status, verified_at, next_verification_at, last_error, anime:anime_id (id, source_status, publication_status)"
    )
    .in("verification_status", statuses)
    .order("next_verification_at", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: true })
    .limit(5);

  if (options.animeId) query = query.eq("anime_id", options.animeId);

  const result = await query;
  assertNoError(result.error, "gagal memilih episode untuk verifikasi");

  for (const row of (result.data ?? []) as unknown as EpisodeWithAnime[]) {
    if (row.anime?.source_status === "UPCOMING") continue;
    if (
      row.next_verification_at &&
      new Date(row.next_verification_at).getTime() > Date.now()
    ) {
      continue;
    }
    return row;
  }

  return null;
}

export async function markEpisodeVerified(
  episode: EpisodeWithAnime,
  stream: {
    server: string;
    quality: string;
    mediaType: "mp4" | "hls";
    embedUrl: string;
    mediaUrl: string;
    headers: Record<string, string>;
    expiresAt: string | null;
  }
): Promise<void> {
  const supabase = createAdminClient();
  const timestamp = nowIso();

  const streamResult = await supabase.from("anime_stream").upsert(
    {
      episode_id: episode.id,
      source: episode.source,
      server: stream.server,
      quality: stream.quality,
      media_type: stream.mediaType,
      embed_url: stream.embedUrl,
      media_url: stream.mediaUrl,
      headers: stream.headers,
      expires_at: stream.expiresAt,
      verification_status: "VERIFIED",
      verified_at: timestamp,
      last_checked_at: timestamp,
      last_error: null,
      updated_at: timestamp,
    },
    { onConflict: "episode_id,server,quality" }
  );
  assertNoError(streamResult.error, "gagal menyimpan stream terverifikasi");

  const status = episode.anime?.source_status ?? "ONGOING";
  const episodeResult = await supabase
    .from("anime_episode")
    .update({
      verification_status: "VERIFIED",
      verified_at: timestamp,
      next_verification_at: nextVerificationAt(status),
      last_error: null,
      updated_at: timestamp,
    })
    .eq("id", episode.id);
  assertNoError(episodeResult.error, "gagal menandai episode terverifikasi");

  await recomputePublication(episode.anime_id);
}

export async function markEpisodeVerificationFailure(
  episode: EpisodeWithAnime,
  message: string,
  options: { definite: boolean }
): Promise<void> {
  const supabase = createAdminClient();
  const timestamp = nowIso();

  if (!options.definite) {
    const update = await supabase
      .from("anime_episode")
      .update({
        last_error: message.slice(0, 500),
        next_verification_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        updated_at: timestamp,
      })
      .eq("id", episode.id);
    assertNoError(update.error, "gagal mencatat kegagalan sementara episode");
    return;
  }

  const episodeResult = await supabase
    .from("anime_episode")
    .update({
      verification_status: "FAILED",
      last_error: message.slice(0, 500),
      next_verification_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      updated_at: timestamp,
    })
    .eq("id", episode.id);
  assertNoError(episodeResult.error, "gagal menandai episode gagal");

  await supabase
    .from("anime_stream")
    .update({
      verification_status: "FAILED",
      last_error: message.slice(0, 500),
      last_checked_at: timestamp,
      updated_at: timestamp,
    })
    .eq("episode_id", episode.id)
    .eq("verification_status", "VERIFIED");

  await recomputePublication(episode.anime_id);
}
