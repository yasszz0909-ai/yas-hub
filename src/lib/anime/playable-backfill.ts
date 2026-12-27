/**
 * Backfill katalog playable-first.
 *
 * Alur satu judul:
 *   inventory -> detail sumber -> strict MAL match -> daftar episode sumber ->
 *   verifikasi minimal satu episode -> simpan mapping + katalog -> publish.
 *
 * Semua langkah idempoten. Cursor disimpan di anime_catalog_sync_state sehingga
 * cron yang terputus dapat melanjutkan tanpa mulai dari awal.
 */

import { getAnimeDbWriter } from "./db-writer";
import {
  getEpisodeEmbedFromSourceDetail,
  getSourceAnimeDetail,
  saveStreamingSourceMapping,
  type AnimeStreamingSourceId,
  type SourceEpisodeReference,
} from "./failover";
import { ANIME_STREAMING_SOURCES, type AnimeStreamingSource } from "./sources.config";
import { findStrictMalMatch } from "./metadata-match";
import { isAdultOrExplicitContent } from "./content-safety";
import type { CatalogRow } from "./catalog-mappers";
import {
  INVENTORY_SOURCE_IDS,
  syncSourceInventory,
  type InventorySourceId,
} from "./source-inventory";
import { normalizeTitle } from "./title-match";

export interface InventoryRow {
  id: number;
  source_id: string;
  source_slug: string;
  source_title: string;
  source_url: string | null;
  mal_id: number | null;
  match_score: number | null;
  status: string;
  failure_reason: string | null;
  playable_episode_count: number;
  checked_at: string | null;
}

export interface BackfillItemResult {
  inventoryId: number;
  sourceId: string;
  sourceSlug: string;
  sourceTitle: string;
  malId?: number;
  status: string;
  reason?: string;
  verifiedEpisodes: number[];
}

export interface BackfillBatchResult {
  processed: number;
  verified: number;
  unavailable: number;
  unmatched: number;
  ambiguous: number;
  adult: number;
  errors: number;
  cursorBefore: number;
  cursorAfter: number;
  hasMore: boolean;
  wrapped: boolean;
  items: BackfillItemResult[];
  error?: string;
}

const BACKFILL_CURSOR_KEY = "inventory-backfill";
const DEFAULT_BATCH_SIZE = 10;
const MAX_BATCH_SIZE = 30;
const REVERIFY_AFTER_DAYS = 3;

function sourceForInventory(sourceId: string): AnimeStreamingSource | undefined {
  return ANIME_STREAMING_SOURCES.find(
    (source) => source.id === sourceId && Boolean(source.baseUrl)
  );
}

function asMillis(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function episodeSelection(episodes: SourceEpisodeReference[]): SourceEpisodeReference[] {
  const seen = new Set<number>();
  const unique = episodes
    .filter((episode) => Number.isInteger(episode.episodeNumber) && episode.episodeNumber > 0)
    .filter((episode) => {
      if (seen.has(episode.episodeNumber)) return false;
      seen.add(episode.episodeNumber);
      return true;
    })
    .sort((a, b) => a.episodeNumber - b.episodeNumber);

  if (unique.length <= 2) return unique;
  return [unique[0], unique[unique.length - 1]];
}

function chooseMetadata(
  existing: Record<string, unknown> | null,
  catalog: CatalogRow
): Record<string, unknown> {
  if (!existing) return { ...catalog };

  const keep = <T>(current: unknown, incoming: T | null | undefined): unknown => {
    if (current !== null && current !== undefined && current !== "") return current;
    return incoming ?? current ?? null;
  };

  return {
    ...catalog,
    title_romaji: keep(existing.title_romaji, catalog.title_romaji) ?? catalog.title_romaji,
    title_english: keep(existing.title_english, catalog.title_english),
    title_indonesian: keep(existing.title_indonesian, catalog.title_indonesian),
    title_normalized: keep(existing.title_normalized, catalog.title_normalized) ?? catalog.title_normalized,
    synopsis: keep(existing.synopsis, catalog.synopsis),
    episodes: keep(existing.episodes, catalog.episodes),
    status: keep(existing.status, catalog.status),
    season: keep(existing.season, catalog.season),
    year: keep(existing.year, catalog.year),
    score: keep(existing.score, catalog.score),
    poster_url: keep(existing.poster_url, catalog.poster_url),
    poster_url_small: keep(existing.poster_url_small, catalog.poster_url_small),
    poster_url_large: keep(existing.poster_url_large, catalog.poster_url_large),
    genres:
      Array.isArray(existing.genres) && existing.genres.length > 0
        ? existing.genres
        : catalog.genres,
    studios:
      Array.isArray(existing.studios) && existing.studios.length > 0
        ? existing.studios
        : catalog.studios,
    source: existing.source ?? catalog.source,
  };
}

async function existingCatalogRow(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  malId: number
): Promise<Record<string, unknown> | null> {
  const { data, error } = await writer
    .from("anime_hub_catalog")
    .select("*")
    .eq("mal_id", malId)
    .maybeSingle();
  if (error || !data) return null;
  return data as Record<string, unknown>;
}

async function upsertVerifiedCatalog(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  catalog: CatalogRow,
  episodeCount: number
): Promise<{ error?: string }> {
  const existing = await existingCatalogRow(writer, catalog.mal_id);
  const merged = chooseMetadata(existing, catalog);
  const now = new Date().toISOString();

  const { error } = await writer.from("anime_hub_catalog").upsert(
    {
      ...merged,
      is_published: true,
      is_safe: true,
      published_at: existing?.published_at ?? now,
      playability_status: "verified",
      playable_episode_count: Math.max(episodeCount, Number(existing?.playable_episode_count ?? 0)),
      playability_checked_at: now,
      playability_reason: "source_episode_verified",
      updated_at: now,
    },
    { onConflict: "mal_id" }
  );

  return error ? { error: error.message } : {};
}

async function anotherSourceStillVerified(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  malId: number,
  exceptInventoryId: number
): Promise<boolean> {
  const { data, error } = await writer
    .from("anime_source_inventory")
    .select("id")
    .eq("mal_id", malId)
    .eq("status", "verified")
    .neq("id", exceptInventoryId)
    .limit(1);
  if (!error && (data?.length ?? 0) > 0) return true;

  const youtube = await writer
    .from("anime_youtube_mapping")
    .select("id")
    .eq("mal_id", malId)
    .eq("status", "resolved")
    .eq("is_official", true)
    .limit(1);
  return !youtube.error && (youtube.data?.length ?? 0) > 0;
}

async function unpublishIfNoPlayback(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  malId: number,
  inventoryId: number,
  reason: string
): Promise<void> {
  if (await anotherSourceStillVerified(writer, malId, inventoryId)) return;
  await writer
    .from("anime_hub_catalog")
    .update({
      is_published: false,
      playability_status: "unavailable",
      playability_checked_at: new Date().toISOString(),
      playability_reason: reason.slice(0, 300),
      updated_at: new Date().toISOString(),
    })
    .eq("mal_id", malId);
}

async function updateInventory(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  id: number,
  values: Record<string, unknown>
): Promise<void> {
  await writer
    .from("anime_source_inventory")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", id);
}

async function verifyOne(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  row: InventoryRow
): Promise<BackfillItemResult> {
  const base = {
    inventoryId: row.id,
    sourceId: row.source_id,
    sourceSlug: row.source_slug,
    sourceTitle: row.source_title,
  };
  const source = sourceForInventory(row.source_id);
  if (!source) {
    return { ...base, status: "error", reason: "sumber_tidak_aktif", verifiedEpisodes: [] };
  }

  const checkedAt = new Date().toISOString();
  const detailResult = await getSourceAnimeDetail(source, row.source_slug);
  const detail = detailResult.detail;
  if (!detail || detail.episodes.length === 0) {
    const reason = detail ? "daftar_episode_kosong" : `detail_${detailResult.outcome}`;
    await updateInventory(writer, row.id, {
      status: "unavailable",
      failure_reason: reason,
      checked_at: checkedAt,
    });
    if (row.mal_id) {
      await unpublishIfNoPlayback(writer, row.mal_id, row.id, reason);
    }
    return { ...base, status: "unavailable", reason, verifiedEpisodes: [] };
  }

  const sourceTitle = detail.title || row.source_title;
  if (
    isAdultOrExplicitContent({
      title: sourceTitle,
      genres: detail.genres,
    })
  ) {
    await updateInventory(writer, row.id, {
      source_title: sourceTitle,
      genre_snapshot: detail.genres,
      status: "adult",
      failure_reason: "konten_dewasa",
      checked_at: checkedAt,
    });
    return { ...base, status: "adult", reason: "konten_dewasa", verifiedEpisodes: [] };
  }

  const match = await findStrictMalMatch(sourceTitle);
  if (match.status !== "matched" || !match.catalog || !match.malId) {
    await updateInventory(writer, row.id, {
      source_title: sourceTitle,
      genre_snapshot: detail.genres,
      mal_id: match.malId ?? null,
      match_score: match.matchScore ?? null,
      status: match.status,
      failure_reason: match.reason ?? null,
      checked_at: checkedAt,
    });
    return {
      ...base,
      sourceTitle,
      malId: match.malId,
      status: match.status,
      reason: match.reason,
      verifiedEpisodes: [],
    };
  }

  const selectedEpisodes = episodeSelection(detail.episodes);
  const verifiedEpisodes: number[] = [];
  const mappingRows: Array<Parameters<typeof saveStreamingSourceMapping>[0][number]> = [];

  for (const episode of selectedEpisodes) {
    const result = await getEpisodeEmbedFromSourceDetail(source, episode);
    mappingRows.push({
      catalog_id: null,
      mal_id: match.malId,
      source_id: source.id as AnimeStreamingSourceId,
      source_title: sourceTitle,
      source_slug: row.source_slug,
      episode_number: episode.episodeNumber,
      status: result.embedUrl ? "resolved" : "unavailable",
      match_score: match.matchScore ?? null,
      last_error: result.embedUrl ? null : `episode_${result.outcome}`,
      checked_at: checkedAt,
    });
    if (result.embedUrl) verifiedEpisodes.push(episode.episodeNumber);
  }

  if (verifiedEpisodes.length === 0) {
    const reason = `stream_episode_tidak_tersedia`;
    await updateInventory(writer, row.id, {
      source_title: sourceTitle,
      genre_snapshot: detail.genres,
      mal_id: match.malId,
      match_score: match.matchScore ?? null,
      status: "unavailable",
      failure_reason: reason,
      checked_at: checkedAt,
    });
    await saveStreamingSourceMapping([
      ...mappingRows,
      {
        catalog_id: null,
        mal_id: match.malId,
        source_id: source.id as AnimeStreamingSourceId,
        source_title: sourceTitle,
        source_slug: row.source_slug,
        episode_number: 0,
        status: "unavailable",
        match_score: match.matchScore ?? null,
        last_error: reason,
        checked_at: checkedAt,
      },
    ]);
    await unpublishIfNoPlayback(writer, match.malId, row.id, reason);
    return { ...base, sourceTitle, malId: match.malId, status: "unavailable", reason, verifiedEpisodes: [] };
  }

  const catalogResult = await upsertVerifiedCatalog(writer, match.catalog, verifiedEpisodes.length);
  if (catalogResult.error) {
    await updateInventory(writer, row.id, {
      source_title: sourceTitle,
      genre_snapshot: detail.genres,
      mal_id: match.malId,
      match_score: match.matchScore ?? null,
      status: "error",
      failure_reason: `katalog_${catalogResult.error.slice(0, 160)}`,
      checked_at: checkedAt,
    });
    return {
      ...base,
      sourceTitle,
      malId: match.malId,
      status: "error",
      reason: "gagal_menyimpan_katalog",
      verifiedEpisodes,
    };
  }

  const saved = await saveStreamingSourceMapping([
    ...mappingRows,
    {
      catalog_id: null,
      mal_id: match.malId,
      source_id: source.id as AnimeStreamingSourceId,
      source_title: sourceTitle,
      source_slug: row.source_slug,
      episode_number: 0,
      status: "resolved",
      match_score: match.matchScore ?? null,
      last_error: null,
      checked_at: checkedAt,
    },
  ]);

  const status = saved ? "verified" : "error";
  const reason = saved ? null : "gagal_menyimpan_mapping";
  await updateInventory(writer, row.id, {
    source_title: sourceTitle,
    genre_snapshot: detail.genres,
    mal_id: match.malId,
    match_score: match.matchScore ?? null,
    status,
    failure_reason: reason,
    playable_episode_count: verifiedEpisodes.length,
    checked_at: checkedAt,
  });

  return {
    ...base,
    sourceTitle,
    malId: match.malId,
    status,
    reason: reason ?? undefined,
    verifiedEpisodes,
  };
}

async function readCursor(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>
): Promise<{ cursor: number; lastCompletedAt: string | null }> {
  const { data } = await writer
    .from("anime_catalog_sync_state")
    .select("cursor_id,last_completed_at")
    .eq("key", BACKFILL_CURSOR_KEY)
    .maybeSingle();
  return {
    cursor: Number(data?.cursor_id ?? 0),
    lastCompletedAt: (data?.last_completed_at as string | null) ?? null,
  };
}

async function writeCursor(
  writer: NonNullable<ReturnType<typeof getAnimeDbWriter>>,
  cursor: number,
  completed: boolean
): Promise<void> {
  const now = new Date().toISOString();
  await writer.from("anime_catalog_sync_state").upsert(
    {
      key: BACKFILL_CURSOR_KEY,
      source_id: "all",
      cursor_id: cursor,
      last_run_at: now,
      updated_at: now,
      ...(completed ? { last_completed_at: now } : {}),
    },
    { onConflict: "key" }
  );
}

function shouldVerify(row: InventoryRow, force: boolean): boolean {
  if (force) return true;
  if (row.status !== "verified") return true;
  const checked = asMillis(row.checked_at);
  return !checked || Date.now() - checked >= REVERIFY_AFTER_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Verifikasi satu batch. Cursor tetap disimpan walau ada kegagalan individual.
 */
export async function backfillPlayableBatch(options: {
  limit?: number;
  force?: boolean;
  sourceIds?: InventorySourceId[];
} = {}): Promise<BackfillBatchResult> {
  const limit = Math.max(1, Math.min(options.limit ?? DEFAULT_BATCH_SIZE, MAX_BATCH_SIZE));
  const writer = getAnimeDbWriter();
  const empty: BackfillBatchResult = {
    processed: 0,
    verified: 0,
    unavailable: 0,
    unmatched: 0,
    ambiguous: 0,
    adult: 0,
    errors: 0,
    cursorBefore: 0,
    cursorAfter: 0,
    hasMore: false,
    wrapped: false,
    items: [],
  };
  if (!writer) return { ...empty, error: "Database belum dikonfigurasi" };

  const sources = (options.sourceIds?.length ? options.sourceIds : INVENTORY_SOURCE_IDS).filter(
    (sourceId) => Boolean(sourceForInventory(sourceId))
  );
  if (sources.length === 0) return { ...empty, error: "Tidak ada sumber aktif" };

  const { cursor } = await readCursor(writer);
  let query = writer
    .from("anime_source_inventory")
    .select("id,source_id,source_slug,source_title,source_url,mal_id,match_score,status,failure_reason,playable_episode_count,checked_at")
    .in("source_id", sources)
    .order("id", { ascending: true })
    .limit(limit);

  if (cursor > 0) query = query.gt("id", cursor);
  const { data, error } = await query;
  if (error) {
    return { ...empty, cursorBefore: cursor, cursorAfter: cursor, error: error.message };
  }

  const rows = (data ?? []) as unknown as InventoryRow[];
  if (rows.length === 0) {
    if (cursor > 0) {
      await writeCursor(writer, 0, true);
      return {
        ...empty,
        cursorBefore: cursor,
        cursorAfter: 0,
        hasMore: false,
        wrapped: true,
      };
    }
    return { ...empty, cursorBefore: cursor, cursorAfter: 0 };
  }

  const items: BackfillItemResult[] = [];
  for (const row of rows) {
    if (!shouldVerify(row, Boolean(options.force))) continue;
    try {
      items.push(await verifyOne(writer, row));
    } catch (verifyError) {
      const reason = verifyError instanceof Error ? `verifikasi_gagal:${verifyError.constructor.name}` : "verifikasi_gagal";
      await updateInventory(writer, row.id, {
        status: "error",
        failure_reason: reason,
        checked_at: new Date().toISOString(),
      });
      items.push({
        inventoryId: row.id,
        sourceId: row.source_id,
        sourceSlug: row.source_slug,
        sourceTitle: row.source_title,
        status: "error",
        reason,
        verifiedEpisodes: [],
      });
    }
  }

  const lastId = rows[rows.length - 1].id;
  const { data: nextRows } = await writer
    .from("anime_source_inventory")
    .select("id")
    .in("source_id", sources)
    .gt("id", lastId)
    .limit(1);
  const hasMore = (nextRows?.length ?? 0) > 0;
  await writeCursor(writer, hasMore ? lastId : 0, !hasMore);

  return {
    processed: items.length,
    verified: items.filter((item) => item.status === "verified").length,
    unavailable: items.filter((item) => item.status === "unavailable").length,
    unmatched: items.filter((item) => item.status === "unmatched").length,
    ambiguous: items.filter((item) => item.status === "ambiguous").length,
    adult: items.filter((item) => item.status === "adult").length,
    errors: items.filter((item) => item.status === "error").length,
    cursorBefore: cursor,
    cursorAfter: hasMore ? lastId : 0,
    hasMore,
    wrapped: !hasMore,
    items,
  };
}

/**
 * Laporkan cakupan final. Semua angka dihitung dari database, bukan estimasi.
 */
export async function getPlayableCoverageReport(): Promise<{
  schemaReady: boolean;
  inventoryTotal: number;
  inventorySources: number;
  uniqueMappedTitles: number;
  verifiedInventory: number;
  verifiedUniqueTitles: number;
  publishedTitles: number;
  unplayablePublishedTitles: number;
  totalVerifiedEpisodes: number;
  failureReasons: Record<string, number>;
  bySource: Array<{ sourceId: string; total: number; verified: number; failed: number }>;
  error?: string;
}> {
  const writer = getAnimeDbWriter();
  const empty = {
    schemaReady: false,
    inventoryTotal: 0,
    inventorySources: 0,
    uniqueMappedTitles: 0,
    verifiedInventory: 0,
    verifiedUniqueTitles: 0,
    publishedTitles: 0,
    unplayablePublishedTitles: 0,
    totalVerifiedEpisodes: 0,
    failureReasons: {} as Record<string, number>,
    bySource: [] as Array<{ sourceId: string; total: number; verified: number; failed: number }>,
  };
  if (!writer) return { ...empty, error: "Database belum dikonfigurasi" };

  const inventory = await writer.from("anime_source_inventory").select("source_id,mal_id,status,failure_reason,playable_episode_count");
  if (inventory.error) return { ...empty, error: inventory.error.message };
  const rows = (inventory.data ?? []) as Array<{
    source_id: string;
    mal_id: number | null;
    status: string;
    failure_reason: string | null;
    playable_episode_count: number | null;
  }>;

  const mapped = new Set<number>();
  const verifiedMal = new Set<number>();
  const failureReasons: Record<string, number> = {};
  const sources = new Map<string, { total: number; verified: number; failed: number }>();
  let verifiedInventory = 0;
  let totalVerifiedEpisodes = 0;

  for (const row of rows) {
    if (row.mal_id) mapped.add(row.mal_id);
    if (row.status === "verified") {
      verifiedInventory += 1;
      if (row.mal_id) verifiedMal.add(row.mal_id);
      totalVerifiedEpisodes += Number(row.playable_episode_count ?? 0);
    } else {
      const reason = row.failure_reason || row.status;
      failureReasons[reason] = (failureReasons[reason] ?? 0) + 1;
    }
    const bucket = sources.get(row.source_id) ?? { total: 0, verified: 0, failed: 0 };
    bucket.total += 1;
    if (row.status === "verified") bucket.verified += 1;
    else bucket.failed += 1;
    sources.set(row.source_id, bucket);
  }

  const published = await writer
    .from("anime_hub_catalog")
    .select("mal_id", { count: "exact" })
    .eq("is_published", true)
    .eq("playability_status", "verified");
  const unplayablePublished = await writer
    .from("anime_hub_catalog")
    .select("mal_id", { count: "exact" })
    .eq("is_published", true)
    .neq("playability_status", "verified");

  return {
    schemaReady: true,
    inventoryTotal: rows.length,
    inventorySources: sources.size,
    uniqueMappedTitles: mapped.size,
    verifiedInventory,
    verifiedUniqueTitles: verifiedMal.size,
    publishedTitles: published.error ? 0 : published.count ?? 0,
    unplayablePublishedTitles: unplayablePublished.error ? 0 : unplayablePublished.count ?? 0,
    totalVerifiedEpisodes,
    failureReasons,
    bySource: Array.from(sources.entries())
      .map(([sourceId, bucket]) => ({ sourceId, ...bucket }))
      .sort((a, b) => b.total - a.total),
    error: published.error?.message ?? unplayablePublished.error?.message,
  };
}

/** Sinkronkan seluruh sumber aktif; dipakai endpoint admin/cron terjadwal. */
export async function syncAllInventories(): Promise<Array<{ sourceId: string; fetched: number; upserted: number; error?: string }>> {
  const results: Array<{ sourceId: string; fetched: number; upserted: number; error?: string }> = [];
  for (const sourceId of INVENTORY_SOURCE_IDS) {
    try {
      const result = await syncSourceInventory(sourceId);
      results.push({
        sourceId,
        fetched: result.fetched,
        upserted: result.upserted,
        ...(result.error ? { error: result.error } : {}),
      });
    } catch (error) {
      results.push({
        sourceId,
        fetched: 0,
        upserted: 0,
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }
  return results;
}

export function normalizedInventoryTitle(title: string): string {
  return normalizeTitle(title);
}
