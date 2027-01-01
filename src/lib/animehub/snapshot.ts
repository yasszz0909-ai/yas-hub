/**
 * Snapshot katalog AnimeHub.
 *
 * Snapshot diekspor oleh AnimeData (workflow 6 jam sekali) ke branch `snapshot`
 * di repo AnimeData. Yas-Hub membaca file statis tersebut (di-cache CDN/GitHub
 * raw + memori proses) sehingga pengunjung tidak membaca Turso untuk katalog,
 * detail, pencarian, filter, sort, atau paginasi.
 */
import type {
  CatalogSort,
  PlaybackStream,
  TursoCatalogAnime,
  TursoCatalogPage,
  TursoEpisode,
} from "./turso";
import { buildSchedule, type SnapshotSchedule, type SnapshotScheduleDay } from "./schedule";

export type { SnapshotSchedule, SnapshotScheduleDay };

const DEFAULT_SNAPSHOT_BASE_URL =
  "https://raw.githubusercontent.com/yasszz0909-ai/AnimeData/snapshot";
const SNAPSHOT_REVALIDATE_SECONDS = 300;
const MEMORY_TTL_MS = 5 * 60 * 1000;

export interface SnapshotManifest {
  version: number;
  generatedAt: string;
  chunkCount: number;
  animeCount: number;
  episodeCount: number;
  catalogFiles: string[];
  episodeFiles: string[];
}

export interface SnapshotDetail {
  anime: TursoCatalogAnime;
  episodes: TursoEpisode[];
  version: number;
}

export interface SnapshotEpisodeStream {
  id: string;
  quality?: string;
  server?: string;
  playbackMode?: "direct" | "embed";
  embedUrl?: string;
  mediaUrl?: string;
  mediaType?: "mp4" | "hls";
  headers?: Record<string, string>;
  expiresAt?: number;
}

type SnapshotEpisode = Omit<TursoEpisode, "streams"> & {
  streams?: SnapshotEpisodeStream[];
};

function baseUrl(): string {
  const configured = process.env.ANIMEHUB_SNAPSHOT_BASE_URL?.trim();
  return (configured || DEFAULT_SNAPSHOT_BASE_URL).replace(/\/+$/, "");
}

/** Hash stabil; harus sama dengan bucketOf() di scripts/export-snapshot.ts. */
export function snapshotBucketOf(slug: string, chunkCount: number): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % chunkCount;
}

const memoryCache = new Map<string, { at: number; value: unknown }>();

async function fetchSnapshotFile<T>(
  name: string,
  tag?: string,
  revalidateSeconds: number = SNAPSHOT_REVALIDATE_SECONDS
): Promise<T> {
  const cacheKey = tag === undefined ? name : `${name}?v=${encodeURIComponent(tag)}`;
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.at < MEMORY_TTL_MS) {
    return cached.value as T;
  }
  const response = await fetch(`${baseUrl()}/${cacheKey}`, {
    next: { revalidate: revalidateSeconds },
  });
  if (!response.ok) {
    throw new Error(`Snapshot ${name} gagal dimuat (${response.status})`);
  }
  const value = (await response.json()) as T;
  memoryCache.set(cacheKey, { at: Date.now(), value });
  return value;
}

let manifestPromise: { at: number; value: Promise<SnapshotManifest> } | null = null;

export function loadSnapshotManifest(): Promise<SnapshotManifest> {
  if (manifestPromise && Date.now() - manifestPromise.at < MEMORY_TTL_MS) {
    return manifestPromise.value;
  }
  const value = fetchSnapshotFile<SnapshotManifest>("manifest.json", undefined, 60).catch((error) => {
    manifestPromise = null;
    throw error;
  });
  manifestPromise = { at: Date.now(), value };
  return value;
}

let catalogPromise: { at: number; value: Promise<{ items: TursoCatalogAnime[]; version: number }> } | null =
  null;

export async function loadSnapshotCatalog(): Promise<{
  items: TursoCatalogAnime[];
  version: number;
}> {
  if (catalogPromise && Date.now() - catalogPromise.at < MEMORY_TTL_MS) {
    return catalogPromise.value;
  }
  const value = (async () => {
    const manifest = await loadSnapshotManifest();
    const chunks = await Promise.all(
      manifest.catalogFiles.map((file) =>
        fetchSnapshotFile<TursoCatalogAnime[]>(file, manifest.generatedAt)
      ),
    );
    return { items: chunks.flat(), version: manifest.version };
  })().catch((error) => {
    catalogPromise = null;
    throw error;
  });
  catalogPromise = { at: Date.now(), value };
  return value;
}

export async function loadSnapshotEpisodes(slug: string): Promise<SnapshotEpisode[]> {
  const manifest = await loadSnapshotManifest();
  const bucket = snapshotBucketOf(slug, manifest.episodeFiles.length || 8);
  const file = manifest.episodeFiles[bucket];
  if (!file) return [];
  const map = await fetchSnapshotFile<Record<string, SnapshotEpisode[]>>(
    file,
    manifest.generatedAt
  );
  return map[slug] ?? [];
}

function compareAnime(sort: CatalogSort | "relevance", tokens: string[]): (a: TursoCatalogAnime, b: TursoCatalogAnime) => number {
  if (sort === "newest") {
    return (a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id);
  }
  if (sort === "title") {
    return (a, b) => a.title.localeCompare(b.title, "id", { sensitivity: "base" }) || a.id.localeCompare(b.id);
  }
  if (sort === "relevance") {
    const score = (item: TursoCatalogAnime) => {
      const title = item.title.toLowerCase();
      const titleAlt = (item.titleAlt ?? "").toLowerCase();
      let value = 0;
      for (const token of tokens) {
        if (title.startsWith(token)) value += 4;
        else if (title.includes(token)) value += 2;
        if (titleAlt.startsWith(token) || titleAlt.includes(token)) value += 1;
      }
      return value;
    };
    return (a, b) =>
      score(b) - score(a) ||
      b.viewCount - a.viewCount ||
      b.updatedAt - a.updatedAt ||
      a.id.localeCompare(b.id);
  }
  return (a, b) =>
    b.viewCount - a.viewCount || b.updatedAt - a.updatedAt || a.id.localeCompare(b.id);
}

/**
 * Tanggal & tahun menurut WIB (UTC+7). Seed harian membuat urutan "Acak"
 * konsisten antarhalaman (tidak ada judul ganda/hilang saat pindah halaman),
 * tapi berganti tiap hari.
 */
function wibNow(now = Date.now()): Date {
  return new Date(now + 7 * 60 * 60 * 1000);
}

function wibDaySeed(now = Date.now()): string {
  return wibNow(now).toISOString().slice(0, 10);
}

export function wibCurrentYear(now = Date.now()): number {
  return wibNow(now).getUTCFullYear();
}

/** Shuffle deterministik (mulberry32) berbasis teks seed. */
function seededShuffle(items: TursoCatalogAnime[], seedText: string): TursoCatalogAnime[] {
  let seed = 0x811c9dc5;
  for (let i = 0; i < seedText.length; i += 1) {
    seed ^= seedText.charCodeAt(i);
    seed = Math.imul(seed, 0x01000193) >>> 0;
  }
  const next = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Urutan default "Acak": judul yang rilis tahun berjalan (WIB) muncul lebih
 * dulu di halaman awal, masing-masing kelompok diacak. Semua judul tetap ada
 * dan bisa dijangkau lewat paginasi.
 */
function orderRandom(items: TursoCatalogAnime[], now = Date.now()): TursoCatalogAnime[] {
  const year = wibCurrentYear(now);
  const seed = wibDaySeed(now);
  const fresh = items.filter((item) => item.year === year);
  const rest = items.filter((item) => item.year !== year);
  return [
    ...seededShuffle(fresh, `${seed}:fresh`),
    ...seededShuffle(rest, `${seed}:rest`),
  ];
}

export type SnapshotStatus = "PLAYABLE" | "COMING_SOON" | "ALL";

interface SnapshotQuery {
  publicationStatus?: SnapshotStatus;
  page?: number;
  pageSize?: number;
  sort?: CatalogSort | "relevance";
  year?: number | null;
  type?: string | null;
  genre?: string | null;
  studio?: string | null;
  season?: string | null;
  text?: string;
}

function querySnapshot(
  items: TursoCatalogAnime[],
  version: number,
  args: SnapshotQuery,
): TursoCatalogPage {
  const status = args.publicationStatus ?? "PLAYABLE";
  const pageSize = Math.min(Math.max(args.pageSize ?? 50, 1), 50);
  const tokens = (args.text ?? "")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? [];

  let filtered = items.filter(
    (item) =>
      (status === "ALL" ? item.publicationStatus !== "HIDDEN" : item.publicationStatus === status) &&
      (!args.year || item.year === args.year) &&
      (!args.type || (item.type ?? "") === args.type) &&
      (!args.genre || item.genres.some((g) => g.toLowerCase() === args.genre!.toLowerCase())) &&
      (!args.studio || (item.studio ?? "").toLowerCase() === args.studio.toLowerCase()) &&
      (!args.season || (item.season ?? "").toLowerCase() === args.season.toLowerCase()),
  );

  if (tokens.length > 0) {
    filtered = filtered.filter((item) => {
      const haystack = `${item.title} ${item.titleAlt ?? ""}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }

  if (args.text && tokens.length === 0) filtered = [];

  const sort = args.sort ?? "random";
  const sorted =
    sort === "random"
      ? orderRandom(filtered)
      : [...filtered].sort(compareAnime(sort, tokens));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(Math.floor(args.page ?? 1), 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
    version,
  };
}

/** Katalog per halaman dari snapshot; mengembalikan null bila snapshot tak tersedia. */
export async function snapshotListPage(args: {
  publicationStatus?: SnapshotStatus;
  page?: number;
  pageSize?: number;
  sort?: CatalogSort;
  year?: number | null;
  type?: string | null;
  genre?: string | null;
  studio?: string | null;
  season?: string | null;
}): Promise<TursoCatalogPage | null> {
  try {
    const { items, version } = await loadSnapshotCatalog();
    return querySnapshot(items, version, { ...args, sort: args.sort ?? "random" });
  } catch {
    return null;
  }
}

export async function snapshotSearchPage(args: {
  text: string;
  publicationStatus?: SnapshotStatus;
  page?: number;
  pageSize?: number;
  sort?: CatalogSort | "relevance";
  year?: number | null;
  type?: string | null;
  genre?: string | null;
  studio?: string | null;
  season?: string | null;
}): Promise<TursoCatalogPage | null> {
  try {
    const { items, version } = await loadSnapshotCatalog();
    return querySnapshot(items, version, { ...args, sort: args.sort ?? "relevance" });
  } catch {
    return null;
  }
}

export async function snapshotDetail(slug: string): Promise<SnapshotDetail | null> {
  try {
    const [{ items, version }, episodes] = await Promise.all([
      loadSnapshotCatalog(),
      loadSnapshotEpisodes(slug),
    ]);
    const anime = items.find((item) => item.slug === slug);
    if (!anime || anime.publicationStatus === "HIDDEN") return null;
    return {
      anime,
      episodes: [...episodes]
        .sort((a, b) => {
          if (a.number === undefined && b.number === undefined) {
            return a.episodeKey.localeCompare(b.episodeKey);
          }
          if (a.number === undefined) return 1;
          if (b.number === undefined) return -1;
          return a.number - b.number;
        })
        .map((episode) => ({
          ...episode,
          streams: (episode.streams ?? []).map((stream) => ({
            id: stream.id,
            quality: stream.quality ?? "Default",
            server: stream.server ?? "",
            playbackMode: stream.playbackMode === "embed" ? "embed" : "direct",
            ...(stream.embedUrl ? { embedUrl: stream.embedUrl } : {}),
            ...(stream.mediaType ? { mediaType: stream.mediaType } : {}),
          })),
        })),
      version,
    };
  } catch {
    return null;
  }
}

/**
 * Cari satu stream di snapshot episode untuk diputar.
 *
 * Snapshot episode dipisah per bucket; seluruh bucket kecil sehingga mencari
 * stream lewat id masih murah (dan hasilnya di-cache di memori proses).
 */
export async function snapshotGetPlaybackStream(
  streamId: string
): Promise<PlaybackStream | null> {
  try {
    const manifest = await loadSnapshotManifest();
    const maps = await Promise.all(
      manifest.episodeFiles.map((file) =>
        fetchSnapshotFile<Record<string, SnapshotEpisode[]>>(file, manifest.generatedAt)
      )
    );
    for (const map of maps) {
      for (const [slug, episodes] of Object.entries(map)) {
        for (const episode of episodes) {
          const stream = (episode.streams ?? []).find(
            (item) => item.id === streamId
          );
          if (!stream) continue;
          if (!stream.embedUrl && Number(stream.expiresAt ?? 0) <= Date.now()) {
            return null;
          }
          const { items } = await loadSnapshotCatalog();
          const anime = items.find((item) => item.slug === slug);
          if (!anime) return null;
          return {
            streamId: stream.id,
            episodeId: episode.id,
            animeId: anime.id,
            mediaUrl: stream.mediaUrl ?? "",
            ...(stream.embedUrl ? { embedUrl: stream.embedUrl } : {}),
            playbackMode: stream.playbackMode === "embed" ? "embed" : "direct",
            mediaType: stream.mediaType === "hls" ? "hls" : "mp4",
            headers: stream.headers ?? {},
            quality: stream.quality ?? "Default",
            server: stream.server ?? "",
            verifiedAt: episode.verifiedAt ?? 0,
            expiresAt: Number(stream.expiresAt ?? 0),
          };
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface ScheduleFileEntry {
  id: string;
  day: number;
  time: string;
  episode?: number | null;
  airingAt?: number | null;
}

let scheduleMapPromise: { at: number; value: Promise<Record<string, ScheduleFileEntry> | null> } | null = null;

/**
 * URL schedule.json. Sumber snapshot bisa memakai URL raw GitHub
 * (`.../AnimeData/snapshot`) atau CDN (`.../repo@snapshot`); keduanya
 * dipetakan ke branch `schedule`. Format lain jatuh ke raw GitHub.
 */
function scheduleJsonUrl(): string {
  const base = baseUrl();
  if (/\/snapshot\/?$/.test(base)) {
    return `${base.replace(/\/snapshot\/?$/, "")}/schedule/schedule.json`;
  }
  if (/@snapshot\/?$/.test(base)) {
    return `${base.replace(/@snapshot\/?$/, "@schedule")}/schedule.json`;
  }
  return "https://raw.githubusercontent.com/yasszz0909-ai/AnimeData/schedule/schedule.json";
}

/** Jadwal ringkas yang disusun AnimeData di branch `schedule` (tanpa database). */
export function loadScheduleMap(): Promise<Record<string, ScheduleFileEntry> | null> {
  if (scheduleMapPromise && Date.now() - scheduleMapPromise.at < MEMORY_TTL_MS) {
    return scheduleMapPromise.value;
  }
  const url = scheduleJsonUrl();
  const value = (async () => {
    try {
      const response = await fetch(url, { next: { revalidate: SNAPSHOT_REVALIDATE_SECONDS } });
      if (!response.ok) return null;
      const payload = (await response.json()) as { entries?: ScheduleFileEntry[] };
      const map: Record<string, ScheduleFileEntry> = {};
      for (const entry of payload.entries ?? []) map[String(entry.id)] = entry;
      return map;
    } catch {
      return null;
    }
  })();
  scheduleMapPromise = { at: Date.now(), value };
  return value;
}

/**
 * Jadwal rilis mingguan (WIB).
 *
 * Sumber utama: file `schedule.json` dari AnimeData (hanya anime berstatus
 * RELEASING menurut AniList). Bila file tak tersedia, pakai data kolom
 * airing_* di snapshot (yang kini juga hanya terisi untuk status RELEASING).
 */
export async function snapshotSchedule(now = Date.now()): Promise<SnapshotSchedule> {
  const { items } = await loadSnapshotCatalog();
  const map = await loadScheduleMap();
  if (!map) return buildSchedule(items, now);
  const merged = items.map((item) => {
    const entry = map[item.id];
    return {
      ...item,
      airingDay: entry ? entry.day : null,
      airingTime: entry ? entry.time : null,
      airingStatus: entry ? "RELEASING" : null,
      airingEpisode: entry?.episode ?? item.airingEpisode ?? null,
      airingAt: entry?.airingAt ?? item.airingAt ?? null,
    };
  });
  return buildSchedule(merged, now);
}

/** Daftar tahun yang tersedia di snapshot (untuk filter tahun). */
export async function snapshotYears(publicationStatus: "PLAYABLE" | "COMING_SOON"): Promise<number[]> {
  try {
    const { items } = await loadSnapshotCatalog();
    const years = new Set<number>();
    for (const item of items) {
      if (item.publicationStatus === publicationStatus && item.year) years.add(item.year);
    }
    return [...years].sort((a, b) => b - a);
  } catch {
    return [];
  }
}
