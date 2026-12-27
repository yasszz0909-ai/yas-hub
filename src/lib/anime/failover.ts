/**
 * Resolusi stream cadangan non-YouTube AnimeHub.
 * Urutan: mapping DB (resolved) -> negative cache 7 hari -> failover live
 * (gelombang paralel 2 sumber, timeout 2,5 dtk/sumber, budget total 6 dtk,
 * melewati sumber merah). Hasil disimpan lewat getAnimeDbWriter().
 */

import { isSupabaseSchemaMissingError } from "@/lib/api-utils";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAnimeDbWriter, getAnimeReader } from "./db-writer";
import { getCircuitOpenSourceIds } from "./health";
import {
  getConfiguredStreamingSources,
  type AnimeStreamingSource,
} from "./sources.config";
import { isAdultOrExplicitContent } from "./content-safety";
import {
  extractOploverzStreamingUrl,
  parseOploverzEpisodes,
  parseOploverzSearchResults,
  selectOploverzEpisode,
} from "./oploverz-adapter";
import {
  extractOtakudesuStreamingUrl,
  parseOtakudesuDetail,
  parseOtakudesuSearchResults,
  selectOtakudesuEpisode,
} from "./otakudesu-adapter";
import {
  extractAnimeSailStreamingUrl,
  parseAnimeSailDetail,
  parseAnimeSailSearchResults,
  selectAnimeSailEpisode,
} from "./animesail-adapter";
import {
  TITLE_MATCH_THRESHOLD,
  normalizeTitle,
  pickBestMatch,
} from "./title-match";

export { normalizeTitle };

export type AnimeStreamingSourceId =
  | "sankavollereii"
  | "sansekai"
  | "oploverz"
  | "otakudesu"
  | "animesail"
  | "akuari"
  | "anitop"
  | "consumet";

export type MappingStatus = "resolved" | "unavailable" | "ambiguous";

export const NEGATIVE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SERIES_EPISODE_SENTINEL = 0;
export const FAILOVER_WAVE_SIZE = 2;
export const FAILOVER_PER_SOURCE_TIMEOUT_MS = 2500;
export const FAILOVER_TOTAL_BUDGET_MS = 6000;

export interface SearchResult {
  malId: number;
  titleRomaji: string;
  titleEnglish?: string;
  titleIndonesian?: string;
  posterUrl?: string;
  source: AnimeStreamingSourceId;
  matchedViaNormalizedTitle: boolean;
}

export interface SourceEpisodeReference {
  episodeNumber: number;
  title: string;
  slug?: string;
  url?: string;
}

export interface SourceAnimeDetail {
  title: string;
  genres: string[];
  episodes: SourceEpisodeReference[];
}

export interface StreamResult {
  sourceId: AnimeStreamingSourceId;
  sourceTitle: string;
  sourceSlug: string;
  episodeNumber?: number;
  embedUrl?: string;
  matchScore: number;
  matchedViaNormalizedTitle: boolean;
}

export interface StreamingSourceMappingRow {
  malId: number;
  sourceId: AnimeStreamingSourceId;
  sourceTitle: string;
  sourceSlug: string;
  episodeNumber: number;
  status: MappingStatus;
  matchScore: number | null;
  checkedAt: string;
  lastError: string | null;
}

export interface ResolveAnimeStreamInput {
  malId: number;
  title: string;
  episodeNumber?: number;
  /** Lewati cache positif/negatif, misalnya setelah URL episode gagal diambil. */
  forceLive?: boolean;
  excludeSourceIds?: AnimeStreamingSourceId[];
}

export interface ResolvedStream {
  status: MappingStatus;
  stream?: StreamResult;
  matchScore?: number;
  fromCache: boolean;
  message?: string;
}

export interface SourceCandidate {
  sourceId: AnimeStreamingSourceId;
  title: string;
  slug: string;
}

type FetchOutcome = "ok" | "empty" | "timeout" | "error";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function fetchJsonWithTimeout(
  url: string,
  timeoutMs: number
): Promise<{ json: unknown; outcome: FetchOutcome }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs));
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      return { json: null, outcome: "error" };
    }
    return { json: await response.json(), outcome: "ok" };
  } catch {
    const aborted = controller.signal.aborted;
    return { json: null, outcome: aborted ? "timeout" : "error" };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchHtmlWithTimeout(
  url: string,
  timeoutMs: number,
  referer: string
): Promise<{ html: string | null; outcome: FetchOutcome }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs));
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        Cookie: "_as_ipin_ct=ID",
        Referer: referer,
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      },
      cache: "no-store",
    });
    if (!response.ok) {
      return { html: null, outcome: "error" };
    }
    return { html: await response.text(), outcome: "ok" };
  } catch {
    const aborted = controller.signal.aborted;
    return { html: null, outcome: aborted ? "timeout" : "error" };
  } finally {
    clearTimeout(timer);
  }
}

function extractArray(json: unknown): Record<string, unknown>[] {
  if (Array.isArray(json)) return json.filter(isRecord);
  if (!isRecord(json)) return [];
  for (const key of ["data", "results", "result", "anime", "list", "items"]) {
    const value = json[key];
    if (Array.isArray(value)) return value.filter(isRecord);
    if (isRecord(value)) {
      for (const nested of ["data", "results", "result", "anime", "list", "items"]) {
        if (Array.isArray(value[nested])) {
          return (value[nested] as unknown[]).filter(isRecord);
        }
      }
    }
  }
  return [];
}

function pickString(record: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return undefined;
}

function buildSourceUrl(source: AnimeStreamingSource, endpoint: string, query: string): string | null {
  if (!source.baseUrl || !endpoint) return null;
  const path = endpoint.replace(":query", encodeURIComponent(query));
  try {
    return new URL(source.baseUrl.replace(/\/+$/, "") + path).toString();
  } catch {
    return null;
  }
}

async function fetchSourceCandidates(
  source: AnimeStreamingSource,
  normalizedTitle: string,
  timeoutMs: number
): Promise<{ candidates: SourceCandidate[]; outcome: FetchOutcome }> {
  const url = buildSourceUrl(source, source.searchEndpoint, normalizedTitle);
  if (!url) return { candidates: [], outcome: "empty" };

  if (source.adapter === "animesail") {
    const { html, outcome } = await fetchHtmlWithTimeout(
      url,
      timeoutMs,
      `${source.baseUrl.replace(/\/+$/, "")}/`
    );
    if (outcome !== "ok" || !html) return { candidates: [], outcome };

    const candidates = parseAnimeSailSearchResults(html)
      .filter((item) => !isAdultOrExplicitContent({ title: item.title }))
      .map((item) => ({
        sourceId: source.id as AnimeStreamingSourceId,
        title: item.title,
        slug: item.slug,
      }));
    return { candidates, outcome: candidates.length > 0 ? "ok" : "empty" };
  }

  const { json, outcome } = await fetchJsonWithTimeout(url, timeoutMs);
  if (outcome !== "ok") return { candidates: [], outcome };

  const rawCandidates: SourceCandidate[] = [];
  if (source.adapter === "oploverz") {
    for (const item of parseOploverzSearchResults(json)) {
      rawCandidates.push({
        sourceId: source.id as AnimeStreamingSourceId,
        title: item.title,
        slug: item.slug,
      });
    }
  } else if (source.adapter === "otakudesu") {
    for (const item of parseOtakudesuSearchResults(json)) {
      if (isAdultOrExplicitContent(item)) continue;
      rawCandidates.push({
        sourceId: source.id as AnimeStreamingSourceId,
        title: item.title,
        slug: item.slug,
      });
    }
  } else {
    const rows = extractArray(json);
    for (const row of rows) {
      const title = pickString(row, ["title", "title_romaji", "name", "judul", "title_en"]);
      const slug = pickString(row, ["slug", "anime_slug", "url", "link", "endpoint", "id"]);
      if (title && slug) {
        rawCandidates.push({
          sourceId: source.id as AnimeStreamingSourceId,
          title,
          slug,
        });
      }
    }
  }

  // Sumber cadangan tidak membawa rating/genre yang lengkap. Tolak judul yang
  // jelas dewasa sejak tahap kandidat sebelum sempat dipilih atau ditampilkan.
  const candidates = rawCandidates.filter(
    (candidate) => !isAdultOrExplicitContent({ title: candidate.title })
  );
  return { candidates, outcome: candidates.length > 0 ? "ok" : "empty" };
}

/**
 * Cari kandidat judul di satu sumber. Mengembalikan array kosong bila gagal.
 */
export async function searchSourceCandidates(
  source: AnimeStreamingSource,
  query: string,
  timeoutMs: number = FAILOVER_PER_SOURCE_TIMEOUT_MS
): Promise<SourceCandidate[]> {
  const result = await fetchSourceCandidates(source, normalizeTitle(query) || query, timeoutMs);
  return result.candidates;
}

/**
 * Alur episode Oploverz butuh dua langkah: detail anime untuk mendapatkan
 * daftar episode, lalu halaman episode untuk mengambil URL streaming.
 */
async function getOploverzEpisodeFromSource(
  source: AnimeStreamingSource,
  slug: string,
  episodeNumber: number
): Promise<{ embedUrl: string | null; outcome: FetchOutcome }> {
  const timeoutMs = source.timeoutMs || FAILOVER_PER_SOURCE_TIMEOUT_MS;
  const detailUrl = buildSourceUrl(source, source.detailEndpoint, slug);
  if (!detailUrl) return { embedUrl: null, outcome: "empty" };

  const detail = await fetchJsonWithTimeout(detailUrl, timeoutMs);
  if (detail.outcome !== "ok" || !detail.json) {
    return { embedUrl: null, outcome: detail.outcome };
  }

  const episodes = parseOploverzEpisodes(detail.json);
  const selected = selectOploverzEpisode(episodes, episodeNumber);
  if (!selected) {
    return { embedUrl: null, outcome: "empty" };
  }
  if (isAdultOrExplicitContent({ title: selected.title })) {
    return { embedUrl: null, outcome: "empty" };
  }

  if (!source.episodeEndpoint) {
    return { embedUrl: null, outcome: "empty" };
  }
  const episodeUrl = buildSourceUrl(source, source.episodeEndpoint, selected.slug);
  if (!episodeUrl) return { embedUrl: null, outcome: "empty" };

  const episode = await fetchJsonWithTimeout(episodeUrl, timeoutMs);
  if (episode.outcome !== "ok" || !episode.json) {
    return { embedUrl: null, outcome: episode.outcome };
  }

  const embedUrl = extractOploverzStreamingUrl(episode.json);
  return { embedUrl, outcome: embedUrl ? "ok" : "empty" };
}

/**
 * Alur episode Otakudesu juga dua langkah: detail untuk daftar episode, lalu
 * endpoint stream per episode.
 */
async function getOtakudesuEpisodeFromSource(
  source: AnimeStreamingSource,
  slug: string,
  episodeNumber: number
): Promise<{ embedUrl: string | null; outcome: FetchOutcome }> {
  const timeoutMs = source.timeoutMs || FAILOVER_PER_SOURCE_TIMEOUT_MS;
  const detailUrl = buildSourceUrl(source, source.detailEndpoint, slug);
  if (!detailUrl) return { embedUrl: null, outcome: "empty" };

  const detail = await fetchJsonWithTimeout(detailUrl, timeoutMs);
  if (detail.outcome !== "ok" || !detail.json) {
    return { embedUrl: null, outcome: detail.outcome };
  }

  const parsed = parseOtakudesuDetail(detail.json);
  if (isAdultOrExplicitContent({ title: parsed.title, genres: parsed.genres })) {
    return { embedUrl: null, outcome: "empty" };
  }

  const selected = selectOtakudesuEpisode(parsed.episodes, episodeNumber);
  if (!selected || isAdultOrExplicitContent({ title: selected.title })) {
    return { embedUrl: null, outcome: "empty" };
  }

  if (!source.episodeEndpoint) {
    return { embedUrl: null, outcome: "empty" };
  }
  const episodeUrl = buildSourceUrl(source, source.episodeEndpoint, selected.slug);
  if (!episodeUrl) return { embedUrl: null, outcome: "empty" };

  const episode = await fetchJsonWithTimeout(episodeUrl, timeoutMs);
  if (episode.outcome !== "ok" || !episode.json) {
    return { embedUrl: null, outcome: episode.outcome };
  }

  const embedUrl = extractOtakudesuStreamingUrl(episode.json);
  return { embedUrl, outcome: embedUrl ? "ok" : "empty" };
}

/**
 * Alur episode AnimeSail: ambil daftar episode dari halaman detail, lalu
 * baca mirror iframe di halaman episode terpilih.
 */
async function getAnimeSailEpisodeFromSource(
  source: AnimeStreamingSource,
  slug: string,
  episodeNumber: number
): Promise<{ embedUrl: string | null; outcome: FetchOutcome }> {
  const timeoutMs = source.timeoutMs || FAILOVER_PER_SOURCE_TIMEOUT_MS;
  const detailUrl = buildSourceUrl(source, source.detailEndpoint, slug);
  if (!detailUrl) return { embedUrl: null, outcome: "empty" };

  const detail = await fetchHtmlWithTimeout(
    detailUrl,
    timeoutMs,
    `${source.baseUrl.replace(/\/+$/, "")}/`
  );
  if (detail.outcome !== "ok" || !detail.html) {
    return { embedUrl: null, outcome: detail.outcome };
  }

  const parsed = parseAnimeSailDetail(detail.html);
  if (isAdultOrExplicitContent({ title: parsed.title, genres: parsed.genres })) {
    return { embedUrl: null, outcome: "empty" };
  }

  const selected = selectAnimeSailEpisode(parsed.episodes, episodeNumber);
  if (!selected || isAdultOrExplicitContent({ title: selected.title })) {
    return { embedUrl: null, outcome: "empty" };
  }

  let episodeUrl: string;
  try {
    const resolved = new URL(selected.url, source.baseUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return { embedUrl: null, outcome: "empty" };
    }
    episodeUrl = resolved.toString();
  } catch {
    return { embedUrl: null, outcome: "empty" };
  }

  const episode = await fetchHtmlWithTimeout(episodeUrl, timeoutMs, detailUrl);
  if (episode.outcome !== "ok" || !episode.html) {
    return { embedUrl: null, outcome: episode.outcome };
  }

  const embedUrl = extractAnimeSailStreamingUrl(episode.html);
  return { embedUrl, outcome: embedUrl ? "ok" : "empty" };
}

/**
 * Ambil embed episode dari suatu sumber (best-effort, untuk pengembangan parser).
 */
export async function getEpisodeFromSource(
  source: AnimeStreamingSource,
  slug: string,
  episodeNumber: number
): Promise<{ embedUrl: string | null; outcome: FetchOutcome }> {
  if (source.adapter === "oploverz") {
    return getOploverzEpisodeFromSource(source, slug, episodeNumber);
  }
  if (source.adapter === "otakudesu") {
    return getOtakudesuEpisodeFromSource(source, slug, episodeNumber);
  }
  if (source.adapter === "animesail") {
    return getAnimeSailEpisodeFromSource(source, slug, episodeNumber);
  }

  const endpoint = source.episodeEndpoint ?? source.detailEndpoint;
  const url = buildSourceUrl(source, endpoint, slug)?.replace(
    ":episode",
    String(episodeNumber)
  );
  if (!url) return { embedUrl: null, outcome: "empty" };

  const { json, outcome } = await fetchJsonWithTimeout(url, source.timeoutMs || FAILOVER_PER_SOURCE_TIMEOUT_MS);
  if (outcome !== "ok" || !json) return { embedUrl: null, outcome };

  const stack: unknown[] = [json];
  while (stack.length > 0) {
    const current = stack.pop();
    if (Array.isArray(current)) {
      stack.push(...current);
      continue;
    }
    if (!isRecord(current)) continue;
    for (const [key, value] of Object.entries(current)) {
      if (typeof value === "string" && /embed|iframe|stream/i.test(key)) {
        if (/^https?:\/\//i.test(value) || value.startsWith("/")) {
          return { embedUrl: value, outcome };
        }
      }
      if (isRecord(value) || Array.isArray(value)) stack.push(value);
    }
  }
  return { embedUrl: null, outcome };
}

/**
 * Ambil metadata + daftar episode sebuah judul langsung dari detail sumber.
 * Dipakai backfill playable-first untuk menghindari asumsi jumlah episode
 * dari metadata eksternal.
 */
export async function getSourceAnimeDetail(
  source: AnimeStreamingSource,
  slug: string
): Promise<{ detail: SourceAnimeDetail | null; outcome: FetchOutcome }> {
  const timeoutMs = source.timeoutMs || FAILOVER_PER_SOURCE_TIMEOUT_MS;
  const detailUrl = buildSourceUrl(source, source.detailEndpoint, slug);
  if (!detailUrl) return { detail: null, outcome: "empty" };

  if (source.adapter === "oploverz") {
    const { json, outcome } = await fetchJsonWithTimeout(detailUrl, timeoutMs);
    if (outcome !== "ok" || !json) return { detail: null, outcome };

    const root = isRecord(json) ? json : {};
    const data = isRecord(root.data) ? root.data : {};
    const details = isRecord(data.details) ? data.details : {};
    const genres = Array.isArray(details.genres)
      ? details.genres.filter((item): item is string => typeof item === "string")
      : [];
    return {
      detail: {
        title: typeof details.title === "string" ? details.title : "",
        genres,
        episodes: parseOploverzEpisodes(json).map((episode) => ({
          episodeNumber: episode.episodeNumber,
          title: episode.title,
          slug: episode.slug,
        })),
      },
      outcome: "ok",
    };
  }

  if (source.adapter === "otakudesu") {
    const { json, outcome } = await fetchJsonWithTimeout(detailUrl, timeoutMs);
    if (outcome !== "ok" || !json) return { detail: null, outcome };
    const parsed = parseOtakudesuDetail(json);
    return {
      detail: {
        title: parsed.title,
        genres: parsed.genres,
        episodes: parsed.episodes.map((episode) => ({
          episodeNumber: episode.episodeNumber,
          title: episode.title,
          slug: episode.slug,
        })),
      },
      outcome: "ok",
    };
  }

  if (source.adapter === "animesail") {
    const { html, outcome } = await fetchHtmlWithTimeout(
      detailUrl,
      timeoutMs,
      `${source.baseUrl.replace(/\/+$/, "")}/`
    );
    if (outcome !== "ok" || !html) return { detail: null, outcome };
    const parsed = parseAnimeSailDetail(html);
    return {
      detail: {
        title: parsed.title,
        genres: parsed.genres,
        episodes: parsed.episodes.map((episode) => ({
          episodeNumber: episode.episodeNumber,
          title: episode.title,
          url: episode.url,
        })),
      },
      outcome: "ok",
    };
  }

  return { detail: null, outcome: "empty" };
}

/**
 * Verifikasi stream dari detail yang sudah diambil. Ini menghindari fetch
 * detail berulang untuk setiap episode saat backfill.
 */
export async function getEpisodeEmbedFromSourceDetail(
  source: AnimeStreamingSource,
  episode: SourceEpisodeReference
): Promise<{ embedUrl: string | null; outcome: FetchOutcome }> {
  const timeoutMs = source.timeoutMs || FAILOVER_PER_SOURCE_TIMEOUT_MS;

  if (source.adapter === "oploverz" || source.adapter === "otakudesu") {
    if (!episode.slug || !source.episodeEndpoint) {
      return { embedUrl: null, outcome: "empty" };
    }
    const episodeUrl = buildSourceUrl(source, source.episodeEndpoint, episode.slug);
    if (!episodeUrl) return { embedUrl: null, outcome: "empty" };

    const { json, outcome } = await fetchJsonWithTimeout(episodeUrl, timeoutMs);
    if (outcome !== "ok" || !json) return { embedUrl: null, outcome };
    const embedUrl =
      source.adapter === "oploverz"
        ? extractOploverzStreamingUrl(json)
        : extractOtakudesuStreamingUrl(json);
    return { embedUrl, outcome: embedUrl ? "ok" : "empty" };
  }

  if (source.adapter === "animesail") {
    if (!episode.url) return { embedUrl: null, outcome: "empty" };
    let episodeUrl: string;
    try {
      const resolved = new URL(episode.url, source.baseUrl);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
        return { embedUrl: null, outcome: "empty" };
      }
      episodeUrl = resolved.toString();
    } catch {
      return { embedUrl: null, outcome: "empty" };
    }
    const { html, outcome } = await fetchHtmlWithTimeout(episodeUrl, timeoutMs, source.baseUrl);
    if (outcome !== "ok" || !html) return { embedUrl: null, outcome };
    const embedUrl = extractAnimeSailStreamingUrl(html);
    return { embedUrl, outcome: embedUrl ? "ok" : "empty" };
  }

  return { embedUrl: null, outcome: "empty" };
}

export async function recordSourceCheck(
  sourceId: AnimeStreamingSourceId,
  checkType: "search" | "detail" | "episode",
  query: string,
  status: "ok" | "empty" | "timeout" | "error",
  responseTimeMs?: number
): Promise<void> {
  const writer = getAnimeDbWriter();
  if (!writer) return;
  try {
    const { error } = await writer.from("anime_source_check").insert({
      source_id: sourceId,
      check_type: checkType,
      query,
      status,
      response_time_ms: responseTimeMs ?? null,
    });
    if (error && !isSupabaseSchemaMissingError(error)) {
      console.warn("Gagal mencatat pemantauan sumber:", error.message);
    }
  } catch {
    // Monitoring tidak boleh memblokir alur utama.
  }
}

interface LiveAttempt {
  sourceId: AnimeStreamingSourceId;
  outcome: FetchOutcome;
  latencyMs: number;
}

interface LiveFailoverResult {
  status: MappingStatus;
  stream?: StreamResult;
  matchScore?: number;
  bestCandidate?: SourceCandidate;
  attempts: LiveAttempt[];
}

async function runLiveFailover(
  title: string,
  episodeNumber: number,
  sources: AnimeStreamingSource[],
  options: { recordMonitoring?: boolean } = {}
): Promise<LiveFailoverResult> {
  const startedAt = Date.now();
  const attempts: LiveAttempt[] = [];
  const collected: SourceCandidate[] = [];
  const normalized = normalizeTitle(title);

  for (let index = 0; index < sources.length; index += FAILOVER_WAVE_SIZE) {
    const remaining = FAILOVER_TOTAL_BUDGET_MS - (Date.now() - startedAt);
    if (remaining <= 0) break;

    const wave = sources.slice(index, index + FAILOVER_WAVE_SIZE);
    const timeout = Math.min(FAILOVER_PER_SOURCE_TIMEOUT_MS, remaining);
    const waveResults = await Promise.all(
      wave.map(async (source) => {
        const sourceStart = Date.now();
        const result = await fetchSourceCandidates(source, normalized, timeout);
        return {
          source,
          candidates: result.candidates,
          outcome: result.outcome,
          latencyMs: Date.now() - sourceStart,
        };
      })
    );

    for (const result of waveResults) {
      attempts.push({
        sourceId: result.source.id as AnimeStreamingSourceId,
        outcome: result.outcome,
        latencyMs: result.latencyMs,
      });
      collected.push(...result.candidates);
      if (options.recordMonitoring) {
        await recordSourceCheck(
          result.source.id as AnimeStreamingSourceId,
          "search",
          normalized,
          result.outcome,
          result.latencyMs
        );
      }
    }

    const current = pickBestMatch(title, collected);
    if (current.best && current.score >= 0.9 && !current.ambiguous) {
      break;
    }
  }

  const best = pickBestMatch(title, collected);
  if (best.best && best.score >= TITLE_MATCH_THRESHOLD) {
    if (best.ambiguous) {
      return {
        status: "ambiguous",
        matchScore: best.score,
        bestCandidate: best.best,
        attempts,
      };
    }
    return {
      status: "resolved",
      matchScore: best.score,
      bestCandidate: best.best,
      stream: {
        sourceId: best.best.sourceId,
        sourceTitle: best.best.title,
        sourceSlug: best.best.slug,
        episodeNumber,
        matchScore: best.score,
        matchedViaNormalizedTitle: true,
      },
      attempts,
    };
  }

  return { status: "unavailable", attempts };
}

interface MappingUpsertRow {
  catalog_id: string | null;
  mal_id: number;
  source_id: string;
  source_title: string;
  source_slug: string;
  episode_number: number;
  status: MappingStatus;
  match_score: number | null;
  last_error: string | null;
  checked_at: string;
}

/**
 * Simpan satu atau beberapa baris mapping sumber cadangan (service role).
 */
export async function saveStreamingSourceMapping(rows: MappingUpsertRow[]): Promise<boolean> {
  const writer = getAnimeDbWriter();
  if (!writer || rows.length === 0) return false;
  try {
    const { error } = await writer
      .from("anime_streaming_source_mapping")
      .upsert(rows, { onConflict: "mal_id,source_id,episode_number" });
    if (error) {
      if (!isSupabaseSchemaMissingError(error)) {
        console.warn("Gagal menyimpan mapping stream:", error.message);
      }
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Tandai mapping yang URL episodenya gagal diambil agar tidak selalu menjadi
 * kandidat pertama pada percobaan berikutnya. TTL negatif yang sama berlaku.
 */
export async function markStreamingMappingUnavailable(
  malId: number,
  episodeNumber: number,
  sourceId: AnimeStreamingSourceId,
  reason = "episode_url_unavailable"
): Promise<boolean> {
  return saveStreamingSourceMapping([
    {
      catalog_id: null,
      mal_id: malId,
      source_id: sourceId,
      source_title: "",
      source_slug: "",
      episode_number: episodeNumber,
      status: "unavailable",
      match_score: null,
      last_error: reason.slice(0, 200),
      checked_at: new Date().toISOString(),
    },
  ]);
}

/**
 * Daftar nomor episode yang benar-benar punya stream terverifikasi.
 * Dipakai halaman detail agar tidak menampilkan episode hasil asumsi metadata.
 */
export async function getVerifiedEpisodesByMalId(
  malId: number
): Promise<Array<{ episodeNumber: number; title: string }>> {
  const reader: SupabaseClient | null = await getAnimeReader();
  if (!reader) return [];
  const [{ data, error }, youtube] = await Promise.all([
    reader
      .from("anime_streaming_source_mapping")
      .select("episode_number,source_title")
      .eq("mal_id", malId)
      .eq("status", "resolved")
      .gt("episode_number", 0)
      .order("episode_number", { ascending: true }),
    reader
      .from("anime_youtube_mapping")
      .select("episode_number")
      .eq("mal_id", malId)
      .eq("status", "resolved")
      .eq("is_official", true)
      .gt("episode_number", 0),
  ]);
  if (error || !data) return [];
  const seen = new Set<number>();
  const episodes: Array<{ episodeNumber: number; title: string }> = [];
  for (const row of [...data, ...(youtube.data ?? [])]) {
    const number = Number(row.episode_number);
    if (!Number.isInteger(number) || number <= 0 || seen.has(number)) continue;
    seen.add(number);
    episodes.push({ episodeNumber: number, title: "" });
  }
  episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
  return episodes;
}

export async function getStreamingMappingsByMalId(
  malId: number,
  episodeNumber: number = SERIES_EPISODE_SENTINEL
): Promise<StreamingSourceMappingRow[]> {
  const reader: SupabaseClient | null = await getAnimeReader();
  if (!reader) return [];
  const { data, error } = await reader
    .from("anime_streaming_source_mapping")
    .select("mal_id, source_id, source_title, source_slug, episode_number, status, match_score, checked_at, last_error")
    .eq("mal_id", malId)
    .eq("episode_number", episodeNumber);
  if (error) return [];
  return (data ?? []).map((row) => ({
    malId: row.mal_id,
    sourceId: row.source_id as AnimeStreamingSourceId,
    sourceTitle: row.source_title ?? "",
    sourceSlug: row.source_slug ?? "",
    episodeNumber: row.episode_number ?? SERIES_EPISODE_SENTINEL,
    status: (row.status as MappingStatus) ?? "resolved",
    matchScore: row.match_score !== null && row.match_score !== undefined ? Number(row.match_score) : null,
    checkedAt: row.checked_at,
    lastError: row.last_error ?? null,
  }));
}

function toStreamResult(row: StreamingSourceMappingRow, episodeNumber: number): StreamResult {
  return {
    sourceId: row.sourceId,
    sourceTitle: row.sourceTitle,
    sourceSlug: row.sourceSlug,
    episodeNumber,
    matchScore: row.matchScore ?? 1,
    matchedViaNormalizedTitle: true,
  };
}

async function persistLiveResult(
  malId: number,
  episodeNumber: number,
  live: LiveFailoverResult
): Promise<void> {
  const now = new Date().toISOString();

  if (live.status === "resolved" && live.stream) {
    await saveStreamingSourceMapping([
      {
        catalog_id: null,
        mal_id: malId,
        source_id: live.stream.sourceId,
        source_title: live.stream.sourceTitle,
        source_slug: live.stream.sourceSlug,
        episode_number: episodeNumber,
        status: "resolved",
        match_score: live.matchScore ?? null,
        last_error: null,
        checked_at: now,
      },
    ]);
    return;
  }

  if (live.status === "ambiguous" && live.bestCandidate) {
    await saveStreamingSourceMapping([
      {
        catalog_id: null,
        mal_id: malId,
        source_id: live.bestCandidate.sourceId,
        source_title: live.bestCandidate.title,
        source_slug: live.bestCandidate.slug,
        episode_number: episodeNumber,
        status: "ambiguous",
        match_score: live.matchScore ?? null,
        last_error: "Judul ambigu, perlu ditinjau admin",
        checked_at: now,
      },
    ]);
    return;
  }

  if (live.attempts.length > 0) {
    const rows: MappingUpsertRow[] = live.attempts.map((attempt) => ({
      catalog_id: null,
      mal_id: malId,
      source_id: attempt.sourceId,
      source_title: "",
      source_slug: "",
      episode_number: episodeNumber,
      status: "unavailable" as MappingStatus,
      match_score: null,
      last_error: attempt.outcome,
      checked_at: now,
    }));
    await saveStreamingSourceMapping(rows);
  }
}

/**
 * Resolusi stream cadangan untuk satu judul/episode.
 * Mapping DB first, lalu negative cache 7 hari, lalu failover live.
 */
export async function resolveAnimeStream(
  input: ResolveAnimeStreamInput
): Promise<ResolvedStream> {
  const title = (input.title || "").trim();
  const episodeNumber =
    Number.isInteger(input.episodeNumber) && (input.episodeNumber as number) > 0
      ? (input.episodeNumber as number)
      : SERIES_EPISODE_SENTINEL;

  if (!Number.isInteger(input.malId) || input.malId <= 0 || !title) {
    return { status: "unavailable", fromCache: false, message: "Judul tidak valid" };
  }

  const existing = await getStreamingMappingsByMalId(input.malId, episodeNumber);
  if (!input.forceLive) {
    const resolved = existing
      .filter((row) => row.status === "resolved" && row.sourceSlug)
      .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0))[0];

    if (resolved) {
      return {
        status: "resolved",
        fromCache: true,
        matchScore: resolved.matchScore ?? undefined,
        stream: toStreamResult(resolved, episodeNumber),
      };
    }

    const now = Date.now();
    const recent = existing
      .filter((row) => {
        const checked = Date.parse(row.checkedAt);
        return Number.isFinite(checked) && now - checked < NEGATIVE_CACHE_TTL_MS;
      })
      .sort((a, b) => Date.parse(b.checkedAt) - Date.parse(a.checkedAt));

    if (recent.length > 0) {
      const latest = recent[0];
      if (latest.status === "ambiguous") {
        return {
          status: "ambiguous",
          fromCache: true,
          matchScore: latest.matchScore ?? undefined,
          message: "Judul ini ambigu di sumber cadangan dan sedang ditinjau admin.",
        };
      }
      return {
        status: "unavailable",
        fromCache: true,
        message: "Judul ini belum tersedia di sumber cadangan.",
      };
    }
  }

  const circuitOpen = await getCircuitOpenSourceIds(
    getConfiguredStreamingSources().map((source) => source.id)
  );
  const excluded = new Set<string>(input.excludeSourceIds ?? []);
  const availableSources = getConfiguredStreamingSources().filter(
    (source) => !circuitOpen.has(source.id)
  );
  const sources = availableSources.filter((source) => !excluded.has(source.id));

  const live = await runLiveFailover(title, episodeNumber, sources, {
    recordMonitoring: true,
  });
  await persistLiveResult(input.malId, episodeNumber, live);

  if (live.status === "resolved") {
    return {
      status: "resolved",
      stream: live.stream,
      matchScore: live.matchScore,
      fromCache: false,
    };
  }
  if (live.status === "ambiguous") {
    return {
      status: "ambiguous",
      matchScore: live.matchScore,
      fromCache: false,
      message: "Judul ini ambigu di sumber cadangan dan sedang ditinjau admin.",
    };
  }
  return {
    status: "unavailable",
    fromCache: false,
    message: "Judul ini belum tersedia di sumber cadangan.",
  };
}

function toSearchResult(stream: StreamResult): SearchResult {
  return {
    malId: 0,
    titleRomaji: stream.sourceTitle,
    source: stream.sourceId,
    matchedViaNormalizedTitle: true,
  };
}

/**
 * Pencarian failover sederhana (tanpa simpan mapping). Dipertahankan untuk
 * kompatibilitas route stream lama.
 */
export async function searchAnimeFallback(
  normalizedTitle: string
): Promise<SearchResult | null> {
  const sources = getConfiguredStreamingSources();
  const live = await runLiveFailover(normalizedTitle, SERIES_EPISODE_SENTINEL, sources);
  if (live.status !== "resolved" || !live.stream) return null;
  return toSearchResult(live.stream);
}

/**
 * Pencarian failover dengan pencatatan pemantauan sumber.
 */
export async function searchAnimeFallbackWithMonitoring(
  normalizedTitle: string
): Promise<SearchResult | null> {
  const sources = getConfiguredStreamingSources();
  const live = await runLiveFailover(normalizedTitle, SERIES_EPISODE_SENTINEL, sources, {
    recordMonitoring: true,
  });
  if (live.status !== "resolved" || !live.stream) return null;
  return toSearchResult(live.stream);
}
