/**
 * Konfigurasi sumber AnimeHub.
 * Semua nilai disimpan server-side dan tidak bocoran ke klien.
 */

export interface AnimeCatalogSource {
  id: string;
  name: string;
  type: 'rest' | 'graphql' | 'jsonapi';
  baseUrl: string;
  priority: number;
  requiresKey: boolean;
  /**
   * true jika ID anime dari sumber ini adalah mal_id yang sah.
   * Sumber dengan nilai false hanya boleh dipakai sebagai pelengkap data,
   * tidak boleh membuat entri katalog baru.
   */
  providesMalId: boolean;
}

import {
  STREAMING_SOURCE_BASE_URLS,
  getStreamingSourceBaseUrl,
  isStreamingSourceConfigured,
} from "./streaming-sources.config";

export { STREAMING_SOURCE_BASE_URLS, getStreamingSourceBaseUrl, isStreamingSourceConfigured };

export interface AnimeStreamingSource {
  id: string;
  name: string;
  baseUrl: string;
  searchEndpoint: string;
  detailEndpoint: string;
  episodeEndpoint: string | null;
  priority: number;
  timeoutMs: number;
  retryCount: number;
  isUnofficial: boolean;
  targetsSubIndo: boolean;
  notes: string;
  /** Parser khusus bila bentuk respons sumber berbeda dari adapter generik. */
  adapter?: "generic" | "oploverz" | "otakudesu" | "animesail";
}

export interface YoutubeOfficialChannel {
  id: string;
  name: string;
  type: 'channel';
  playlistSupport: boolean;
}

/**
 * Katalog metadata (prioritas 1 = tertinggi).
 * Semua tanpa API key. Base URL literal di kode (tanpa environment variable).
 */
export const ANIME_CATALOG_SOURCES: readonly AnimeCatalogSource[] = Object.freeze([
  {
    id: 'jikan',
    name: 'Jikan (MyAnimeList)',
    type: 'rest',
    baseUrl: 'https://api.jikan.moe/v4',
    priority: 1,
    requiresKey: false,
    providesMalId: true,
  },
  {
    id: 'anilist',
    name: 'AniList',
    type: 'graphql',
    baseUrl: 'https://graphql.anilist.co',
    priority: 2,
    requiresKey: false,
    providesMalId: true,
  },
  {
    id: 'kitsu',
    name: 'Kitsu',
    type: 'jsonapi',
    baseUrl: 'https://kitsu.io/api/edge',
    priority: 3,
    requiresKey: false,
    // ID Kitsu bukan mal_id, jadi tidak boleh membuat entri katalog baru.
    providesMalId: false,
  },
  {
    id: 'shikimori',
    name: 'Shikimori',
    type: 'rest',
    baseUrl: 'https://shikimori.one/api',
    priority: 4,
    requiresKey: false,
    // ID anime Shikimori sama dengan mal_id.
    providesMalId: true,
  },
  {
    id: 'ann',
    name: 'Anime News Network',
    type: 'rest',
    baseUrl: 'https://www.animenewsnetwork.com/encyclopedia/api.php',
    priority: 5,
    requiresKey: false,
    // ANN memakai ID ensiklopedia sendiri, bukan mal_id.
    providesMalId: false,
  },
]);

/**
 * Channel YouTube resmi (prioritas streaming 1).
 */
export const YOUTUBE_OFFICIAL_CHANNELS: readonly YoutubeOfficialChannel[] = Object.freeze([
  { id: 'muse_id', name: 'Muse Indonesia', type: 'channel', playlistSupport: true },
  { id: 'ani_one_id', name: 'Ani-One Indonesia', type: 'channel', playlistSupport: true },
]);

/**
 * Sumber streaming non-YouTube publik (prioritas streaming 2 / cadangan).
 * Semua bersifat non-resmi, tanpa jaminan uptime.
 * Base URL kosong berarti sumber belum dikonfigurasi dan akan dilewati.
 */
export const ANIME_STREAMING_SOURCES: AnimeStreamingSource[] = [
  {
    id: 'sankavollereii',
    name: 'SankaVollereii',
    baseUrl: STREAMING_SOURCE_BASE_URLS.sankavollereii,
    searchEndpoint: '/anime/sankavollereii/search/:query',
    detailEndpoint: '/anime/sankavollereii/detail/:slug',
    episodeEndpoint: '/anime/sankavollereii/episode/:slug',
    priority: 1,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: true,
    notes: 'Target utama streaming sub Indo tanpa self-host',
  },
  {
    id: 'oploverz',
    name: 'Oploverz',
    baseUrl: STREAMING_SOURCE_BASE_URLS.oploverz,
    searchEndpoint: '/oploverz/search?q=:query',
    detailEndpoint: '/oploverz/anime/:query',
    episodeEndpoint: '/oploverz/episode/:query',
    priority: 1,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: true,
    adapter: 'oploverz',
    notes: 'Cadangan sub Indo lewat Wajik Anime API; parser episode khusus',
  },
  {
    id: 'otakudesu',
    name: 'Otakudesu',
    baseUrl: STREAMING_SOURCE_BASE_URLS.otakudesu,
    searchEndpoint: '/api/anime/search?q=:query',
    detailEndpoint: '/api/anime/details/:query',
    episodeEndpoint: '/api/anime/stream/:query',
    priority: 2,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: true,
    adapter: 'otakudesu',
    notes: 'Cadangan sub Indo lewat Otakudesu API; stream episode lama tidak selalu tersedia',
  },
  {
    id: 'animesail',
    name: 'AnimeSail',
    baseUrl: STREAMING_SOURCE_BASE_URLS.animesail,
    searchEndpoint: '/?s=:query',
    detailEndpoint: '/anime/:query',
    episodeEndpoint: null,
    priority: 3,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: true,
    adapter: 'animesail',
    notes: 'Cadangan sub Indo dari AnimeX; parser HTML, episode, dan mirror iframe',
  },
  {
    id: 'sansekai',
    name: 'Sansekai API',
    baseUrl: STREAMING_SOURCE_BASE_URLS.sansekai,
    searchEndpoint: '/search/:query',
    detailEndpoint: '/detail/:slug',
    episodeEndpoint: '/episode/:slug',
    priority: 2,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: true,
    notes: 'Nonaktif: endpoint membutuhkan API key yang tidak tersedia',
  },
  {
    id: 'akuari',
    name: 'Akuari API',
    baseUrl: STREAMING_SOURCE_BASE_URLS.akuari,
    searchEndpoint: '/search/:query',
    detailEndpoint: '/detail/:slug',
    episodeEndpoint: '/episode/:slug',
    priority: 3,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: false,
    notes: 'Lebih cocok untuk data aplikasi/bot, bukan video utama',
  },
  {
    id: 'anitop',
    name: 'Anitop / Anitrendz',
    baseUrl: STREAMING_SOURCE_BASE_URLS.anitop,
    searchEndpoint: '/search/:query',
    detailEndpoint: '/detail/:slug',
    episodeEndpoint: null,
    priority: 4,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: false,
    notes: 'Hanya data musim yang sedang tren, tidak untuk video',
  },
  {
    id: 'consumet',
    name: 'Consumet (Instance Publik)',
    baseUrl: STREAMING_SOURCE_BASE_URLS.consumet,
    searchEndpoint: '/search/:query',
    detailEndpoint: '/detail/:slug',
    episodeEndpoint: '/episode/:slug',
    priority: 5,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: false,
    notes: 'Mayoritas bahasa Inggris, host gratis sering dimatikan',
  },
];

/**
 * Daftar sumber streaming yang sudah punya base URL dan siap dicoba.
 */
export function getConfiguredStreamingSources(): AnimeStreamingSource[] {
  return ANIME_STREAMING_SOURCES.filter((source) => Boolean(source.baseUrl));
}

/**
 * Cari konfigurasi sumber katalog berdasarkan id.
 */
export function getCatalogSource(id: string): AnimeCatalogSource | undefined {
  return ANIME_CATALOG_SOURCES.find((source) => source.id === id);
}

// Sumber sudah diurutkan berdasarkan prioritas (1 = tertinggi) dalam deklarasi di atas.

/**
 * Batas waktu total mencoba semua sumber streaming (milidetik).
 */
export const ANIME_STREAMING_TIMEOUT_TOTAL_MS = 15000;

/**
 * Batas waktu per sumber streaming (milidetik).
 */
export const ANIME_STREAMING_TIMEOUT_PER_SOURCE_MS = 4500;
