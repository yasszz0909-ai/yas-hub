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
}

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
}

export interface YoutubeOfficialChannel {
  id: string;
  name: string;
  type: 'channel';
  playlistSupport: boolean;
}

/**
 * Katalog metadata (prioritas 1 = tertinggi).
 * Semua tanpa API key.
 */
export const ANIME_CATALOG_SOURCES: readonly AnimeCatalogSource[] = Object.freeze([
  { id: 'jikan', name: 'Jikan (MyAnimeList)', type: 'rest', baseUrl: '', priority: 1, requiresKey: false },
  { id: 'anilist', name: 'AniList', type: 'graphql', baseUrl: '', priority: 2, requiresKey: false },
  { id: 'kitsu', name: 'Kitsu', type: 'jsonapi', baseUrl: '', priority: 3, requiresKey: false },
  { id: 'shikimori', name: 'Shikimori', type: 'rest', baseUrl: '', priority: 4, requiresKey: false },
  { id: 'ann', name: 'Anime News Network', type: 'rest', baseUrl: '', priority: 5, requiresKey: false },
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
 */
export const ANIME_STREAMING_SOURCES: AnimeStreamingSource[] = [
  {
    id: 'sankavollereii',
    name: 'SankaVollereii',
    baseUrl: '',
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
    id: 'sansekai',
    name: 'Sansekai API',
    baseUrl: 'https://api.sansekai.my.id/',
    searchEndpoint: '/search/:query',
    detailEndpoint: '/detail/:slug',
    episodeEndpoint: '/episode/:slug',
    priority: 2,
    timeoutMs: 4500,
    retryCount: 1,
    isUnofficial: true,
    targetsSubIndo: true,
    notes: 'Host publik, uptime tidak terjamin',
  },
  {
    id: 'akuari',
    name: 'Akuari API',
    baseUrl: '',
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
    baseUrl: '',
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
    baseUrl: '',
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
// Sumber sudah diurutkan berdasarkan prioritas (1 = tertinggi) dalam deklarasi di atas.

/**
 * Batas waktu total mencoba semua sumber streaming (milidetik).
 */
export const ANIME_STREAMING_TIMEOUT_TOTAL_MS = 15000;

/**
 * Batas waktu per sumber streaming (milidetik).
 */
export const ANIME_STREAMING_TIMEOUT_PER_SOURCE_MS = 4500;
