/** Provider metadata yang dikenal. Harus sama dengan aturan provider di database. */
export const METADATA_PROVIDERS = ["anilist", "tenrai", "kitsu", "tmdb"] as const;

export type MetadataProvider = (typeof METADATA_PROVIDERS)[number];

/** Cek nilai dari luar (payload API, URL) sebelum dipakai sebagai provider. */
export function isMetadataProvider(value: unknown): value is MetadataProvider {
  return typeof value === "string" && (METADATA_PROVIDERS as readonly string[]).includes(value);
}

export type AnimeStreamingStatus = "available" | "matched" | "pending" | "unavailable";

/** Status tonton pada Watchlist. Harus sama dengan aturan database (017). */
export const WATCH_STATUSES = ["planned", "watching", "completed", "dropped"] as const;

export type WatchStatus = (typeof WATCH_STATUSES)[number];

export function isWatchStatus(value: unknown): value is WatchStatus {
  return typeof value === "string" && (WATCH_STATUSES as readonly string[]).includes(value);
}

export const WATCH_STATUS_LABELS: Record<WatchStatus, string> = {
  planned: "Rencana",
  watching: "Sedang ditonton",
  completed: "Selesai",
  dropped: "Berhenti",
};

export interface AnimeEpisode {
  /** Nomor episode (1-based). */
  number: number;
  /** Judul episode (opsional). */
  title?: string;
  /** Tanggal rilis ISO (opsional). */
  releaseDate?: string;
  /** Durasi dalam menit (opsional). */
  duration?: number;
}

export interface ReleaseScheduleEntry {
  /** Hari rilis (mis. "Monday" atau "Senin"). */
  day: string;
  /** Jam rilis (mis. "14:30"). */
  hour: string;
  /** Zona waktu (mis. "Asia/Jakarta"). */
  timezone?: string;
}

export interface Anime {
  /** Numeric id from the source provider (AniList id or MyAnimeList id for Tenrai). */
  id: number;
  provider: MetadataProvider;
  title: string;
  titleEnglish?: string;
  titleNative?: string;
  synonyms: string[];
  coverImage?: string;
  bannerImage?: string;
  synopsis?: string;
  genres: string[];
  /** Normalized status: ongoing | completed | upcoming | unknown */
  status: "ongoing" | "completed" | "upcoming" | "unknown";
  statusLabel?: string;
  episodes?: number;
  year?: number;
  /** Rating normalized to 0-100 (AniList averageScore, or Tenrai score x10). */
  score?: number;
  /** AniList popularity count. Undefined for Tenrai. */
  popularity?: number;
  format?: string;
  /** Durasi per episode dalam menit (jika tersedia). */
  duration?: number;
  /** Musim rilis: WINTER | SPRING | SUMMER | FALL (jika tersedia). */
  season?: string;
  /** URL trailer (YouTube atau situs) (opsional). */
  trailer?: string;
  /** Studio produksi (jika tersedia). */
  studios?: string[];
  /** Daftar episode (jika tersedia dari sumber metadata). */
  episodesList?: AnimeEpisode[];
  /** Jadwal rilis (jika tersedia). */
  releaseSchedule?: ReleaseScheduleEntry[];
  siteUrl?: string;
  /** Sumber metadata yang digabung untuk entri ini (mis. anilist, tenrai, kitsu). */
  metadataSources?: MetadataProvider[];
  /** Diisi API katalog: true bila judul cocok dengan sumber streaming aktif. */
  playable?: boolean;
  /** Status streaming: tersedia (terverifikasi), matched (judul cocok, belum diverifikasi), atau unavailable. */
  streamingStatus?: AnimeStreamingStatus;
}

export interface RelatedAnime {
  id: number;
  provider: MetadataProvider;
  title: string;
  coverImage?: string;
}

export interface AnimeDetail extends Anime {
  related: RelatedAnime[];
  studios: string[];
}

export interface AnimeListFilters {
  query?: string;
  genre?: string;
  status?: "ongoing" | "completed" | "";
  year?: number | "";
  season?: "WINTER" | "SPRING" | "SUMMER" | "FALL";
}

export type AnimeListSort = "TRENDING_DESC" | "POPULARITY_DESC" | "START_DATE_DESC";

export interface AnimeListResult {
  items: Anime[];
  page: number;
  hasNextPage: boolean;
  /** Sumber utama (sumber pertama yang berhasil). */
  source: MetadataProvider;
  /** Semua sumber metadata yang digabung untuk halaman ini. */
  sources?: MetadataProvider[];
}

export type StreamingProvider = "youtube" | "dailymotion" | "archive" | "hls" | "proxy";

export interface SubtitleTrack {
  /** Bahasa subtitle (mis. "id", "en", "ja") */
  lang: string;
  /** Label untuk ditampilkan ke pengguna (mis. "Indonesia", "English") */
  label: string;
  /** URL file subtitle (.vtt atau .srt) - harus melalui proxy CORS jika cross-origin */
  url: string;
  /** Default subtitle yang aktif saat player dimuat */
  isDefault: boolean;
}

export interface AnimeStreamingSource {
  provider: StreamingProvider;
  /** Label untuk ditampilkan ke pengguna (mis. "Muse Indonesia", "Otakudesu Server 1", "Internet Archive") */
  label: string;
  /** URL sumber asli (untuk referensi) */
  sourceUrl?: string;
  /** URL video mentah yang dapat diputar langsung (.m3u8, .mp4) - sudah melalui proxy CORS jika diperlukan */
  videoUrl?: string;
  /** Ketersediaan wilayah (ISO 3166-1 alpha-2, kosong = tidak terbatas) */
  regionAvailability?: string[];
  licenseVerification: "verified" | "unverified" | "pending";
  /** Status embed: "allowed" = bisa diputar di dalam website, "unknown" = belum diuji, "blocked" = tidak bisa di-embed */
  embeddingStatus: "allowed" | "unknown" | "blocked";
  /** Kualitas maksimum yang diketahui (opsional) */
  maxQuality?: "360p" | "480p" | "720p" | "1080p";
  /** Tanggal verifikasi terakhir (ISO string) */
  verifiedAt?: string;
  /** Status verifikasi overall */
  verificationStatus: "verified" | "pending" | "unavailable";
  /** Track subtitle yang tersedia untuk sumber ini */
  subtitles?: SubtitleTrack[];
  /** Estimasi buffering detik (opsional, untuk UI) */
  bufferEstimateSeconds?: number;
}

/** Spesifik untuk YouTube playlist/video */
export interface YouTubeStreamSource extends AnimeStreamingSource {
  provider: "youtube";
  playlistId?: string;
  videoId?: string;
  channelName: string;
  channelUrl: string;
  language?: string;
}

/** Spesifik untuk Dailymotion video */
export interface DailymotionStreamSource extends AnimeStreamingSource {
  provider: "dailymotion";
  videoId: string;
  channelName?: string;
}

/** Spesifik untuk Internet Archive item */
export interface ArchiveStreamSource extends AnimeStreamingSource {
  provider: "archive";
  identifier: string;
  title: string;
  embedUrl: string;
  posterUrl?: string;
  licenseStatus: "cc" | "public-domain-marker" | "unknown";
}

/** Spesifik untuk HLS (.m3u8) + WebVTT */
export interface HlsStreamSource extends AnimeStreamingSource {
  provider: "hls";
  manifestUrl: string;
  subtitleUrl?: string;
  subtitleLang?: string;
}

/** Spesifik untuk Proxy Video (.m3u8 / .mp4 melalui Cloudflare Worker) */
export interface ProxyStreamSource extends AnimeStreamingSource {
  provider: "proxy";
  /** URL proxy yang mengembalikan .m3u8 atau .mp4 mentah */
  videoUrl: string;
  /** Tipe konten: "hls" untuk .m3u8, "mp4" untuk .mp4 */
  contentType: "hls" | "mp4";
  /** URL referer asli (untuk logging / debugging) */
  originalReferer?: string;
}

export type StreamSource = YouTubeStreamSource | DailymotionStreamSource | ArchiveStreamSource | HlsStreamSource | ProxyStreamSource;

export interface PlayableAnime {
  animeId: number;
  provider: MetadataProvider;
  providerAnimeId: number;
  /** Semua sumber streaming yang tersedia untuk anime ini. */
  sources: StreamSource[];
  /** Sumber default yang akan dimuat pertama kali. */
  defaultSourceIndex: number;
  lastVerifiedAt?: string;
}

export interface LibraryItem {
  animeId: number;
  provider: MetadataProvider;
  title: string;
  coverImage?: string;
  episodeLabel?: string;
  positionSeconds?: number;
  updatedAt?: string;
  /** Status tonton (khusus Watchlist). */
  watchStatus?: WatchStatus;
  /** Jumlah episode yang sudah ditonton (khusus Watchlist). */
  episodesWatched?: number;
}

/**
 * Keadaan data akun AnimeHub.
 * - ok: data bisa dibaca dan ditulis.
 * - loading: permintaan belum selesai.
 * - need-login: pengguna belum masuk.
 * - not-configured: kunci Supabase belum diatur di server.
 * - table-missing: tabel data pengguna belum ada di database.
 * - server-error: server membalas galat lain.
 * - offline: koneksi ke server gagal.
 */
export type AnimeLibraryStatus =
  | "ok"
  | "loading"
  | "need-login"
  | "not-configured"
  | "table-missing"
  | "server-error"
  | "offline";

export interface AnimeUserLibrary {
  watchlist: LibraryItem[];
  favorites: LibraryItem[];
  history: LibraryItem[];
  /** Dipertahankan untuk pemakai lama. Bernilai true hanya saat status "ok". */
  schemaReady: boolean;
  configured: boolean;
  status: AnimeLibraryStatus;
}
