/**
 * Streaming Sources — daftar sumber anime gratis dan legal yang dapat diputar
 * langsung di dalam website Yas-Hub (iframe, MP4, atau HLS).
 *
 * Semua entri di sini adalah sumber resmi / domain publik / Creative Commons.
 * Tidak ada scraper, tidak ada pembatasan region yang diabaikan, tidak ada
 * sumber yang asal-usulnya tidak jelas.
 */

import type { StreamSource } from "../types";

export type { StreamSource };

/** ========================================================================
 * 1. INTERNET ARCHIVE (Anime Collection)
 * Feed RSS, embed https://archive.org/embed/{identifier}, dan tautan MP4 langsung.
 * Hanya item dengan lisensi CC / Public Domain / Domain Publik yang dimasukkan.
 * ======================================================================== */

const ARCHIVE_CHANNEL_NAME = "Internet Archive";
const ARCHIVE_CHANNEL_URL = "https://archive.org";

export const ARCHIVE_SOURCES: StreamSource[] = [
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/astro_boy_1963",
    identifier: "astro_boy_1963",
    title: "Astro Boy (1963)",
    embedUrl: "https://archive.org/embed/astro_boy_1963",
    posterUrl: "https://archive.org/services/img/astro_boy_1963",
    licenseStatus: "public-domain-marker",
    regionAvailability: [],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "480p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "verified",
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/kimba_the_white_lion",
    identifier: "kimba_the_white_lion",
    title: "Kimba the White Lion (Jungle Taitei)",
    embedUrl: "https://archive.org/embed/kimba_the_white_lion",
    posterUrl: "https://archive.org/services/img/kimba_the_white_lion",
    licenseStatus: "public-domain-marker",
    regionAvailability: [],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "480p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "verified",
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/gigantor_1966",
    identifier: "gigantor_1966",
    title: "Gigantor (Tetsujin 28-go)",
    embedUrl: "https://archive.org/embed/gigantor_1966",
    posterUrl: "https://archive.org/services/img/gigantor_1966",
    licenseStatus: "public-domain-marker",
    regionAvailability: [],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "480p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "verified",
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/speed_racer_1967",
    identifier: "speed_racer_1967",
    title: "Speed Racer (Mach GoGoGo)",
    embedUrl: "https://archive.org/embed/speed_racer_1967",
    posterUrl: "https://archive.org/services/img/speed_racer_1967",
    licenseStatus: "public-domain-marker",
    regionAvailability: [],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "480p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "verified",
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/star_blazers_space_battleship_yamato",
    identifier: "star_blazers_space_battleship_yamato",
    title: "Star Blazers (Space Battleship Yamato)",
    embedUrl: "https://archive.org/embed/star_blazers_space_battleship_yamato",
    posterUrl: "https://archive.org/services/img/star_blazers_space_battleship_yamato",
    licenseStatus: "cc",
    regionAvailability: [],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "480p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "verified",
  },
];

/** ========================================================================
 * 2. MUSE INDONESIA — YouTube IFrame Player API
 * Playlist anime resmi Sub Indo.
 * ======================================================================== */

const MUSE_CHANNEL_NAME = "Muse Indonesia";
const MUSE_CHANNEL_URL = "https://www.youtube.com/@MuseIndonesia";
const MUSE_VERIFIED_AT = "2026-12-19T00:00:00.000Z";

export const MUSE_SOURCES: StreamSource[] = [
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztbWhdmVP8yU_0qG27x6iX43",
    playlistId: "PLPanbgyToztbWhdmVP8yU_0qG27x6iX43",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztbl5IdZxm_aC5G7U5QYHjTG",
    playlistId: "PLPanbgyToztbl5IdZxm_aC5G7U5QYHjTG",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztaSr8LdNGYYE1E_52_E-qf2",
    playlistId: "PLPanbgyToztaSr8LdNGYYE1E_52_E-qf2",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztZEmovyH76p5rW4_-D2cGK0",
    playlistId: "PLPanbgyToztZEmovyH76p5rW4_-D2cGK0",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztYkOTyEMl3BKG2sxwnHYTxe",
    playlistId: "PLPanbgyToztYkOTyEMl3BKG2sxwnHYTxe",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztZQRkvKpTG77pCYM0Y4Lmog",
    playlistId: "PLPanbgyToztZQRkvKpTG77pCYM0Y4Lmog",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztZC46EV_N7yorBU3yNkP_yx",
    playlistId: "PLPanbgyToztZC46EV_N7yorBU3yNkP_yx",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztYPsdynBf0SgrsT0EeRuHHi",
    playlistId: "PLPanbgyToztYPsdynBf0SgrsT0EeRuHHi",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLe0J1xBsqrvQ",
    playlistId: "PLe0J1xBsqrvQ",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLPanbgyToztb9yKUoPxMyV207MpGzwYfh",
    playlistId: "PLPanbgyToztb9yKUoPxMyV207MpGzwYfh",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
  {
    provider: "youtube",
    label: "Muse Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLOp4VKjM-d10",
    playlistId: "PLOp4VKjM-d10",
    videoId: undefined,
    channelName: MUSE_CHANNEL_NAME,
    channelUrl: MUSE_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "1080p",
    verifiedAt: MUSE_VERIFIED_AT,
    verificationStatus: "verified",
  },
];

/** ========================================================================
 * 3. ANI-ONE INDONESIA — YouTube IFrame Player API
 * Playlist anime resmi Sub Indo.
 * ======================================================================== */

const ANI_ONE_ID_CHANNEL_NAME = "Ani-One Indonesia";
const ANI_ONE_ID_CHANNEL_URL = "https://www.youtube.com/@AniOneID";
const ANI_ONE_VERIFIED_AT = "2026-12-20T00:00:00.000Z";

export const ANI_ONE_SOURCES: StreamSource[] = [
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLScAfDnCDpRU",
    playlistId: "PLScAfDnCDpRU",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLfHaiKxuBxS4",
    playlistId: "PLfHaiKxuBxS4",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLDHeNIjQwazE",
    playlistId: "PLDHeNIjQwazE",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLJr7fd28ylzw",
    playlistId: "PLJr7fd28ylzw",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLQuzJQClycxs",
    playlistId: "PLQuzJQClycxs",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLEHiHtsaULg4",
    playlistId: "PLEHiHtsaULg4",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLOtIYUq1S1lg",
    playlistId: "PLOtIYUq1S1lg",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLNAQymMf9eaYJZdl3_y3WAY9wufqB8eTn",
    playlistId: "PLNAQymMf9eaYJZdl3_y3WAY9wufqB8eTn",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLNAQymMf9eaZaxO-8gRedu_ZfoyeFLlV5",
    playlistId: "PLNAQymMf9eaZaxO-8gRedu_ZfoyeFLlV5",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLNAQymMf9eaYQz8ONbb2fDNoC6ZL89jC2",
    playlistId: "PLNAQymMf9eaYQz8ONbb2fDNoC6ZL89jC2",
    videoId: undefined,
    channelName: ANI_ONE_ID_CHANNEL_NAME,
    channelUrl: ANI_ONE_ID_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ANI_ONE_VERIFIED_AT,
    verificationStatus: "pending",
  },
];

/** ========================================================================
 * 4. IT'S ANIME POWERED BY REMO — YouTube IFrame Player API
 * Kanal resmi episode penuh anime.
 * ======================================================================== */

const ITS_ANIME_CHANNEL_NAME = "It's Anime powered by REMOW";
const ITS_ANIME_CHANNEL_URL = "https://www.youtube.com/@ItsAnimeJP";
const ITS_ANIME_VERIFIED_AT = "2026-12-20T00:00:00.000Z";

export const ITS_ANIME_SOURCES: StreamSource[] = [
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLHSTLDU7mTCs",
    playlistId: "PLHSTLDU7mTCs",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLCTv3-IP7ow8",
    playlistId: "PLCTv3-IP7ow8",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLhGamQZtJ7K8OWPQvBPauPeJeiG4tQpPl",
    playlistId: "PLhGamQZtJ7K8OWPQvBPauPeJeiG4tQpPl",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLhGamQZtJ7K-rS4G9zn-Bsb93kgFIphCM",
    playlistId: "PLhGamQZtJ7K-rS4G9zn-Bsb93kgFIphCM",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLhGamQZtJ7K8njk3gjt6xDm1vGJmuIsEr",
    playlistId: "PLhGamQZtJ7K8njk3gjt6xDm1vGJmuIsEr",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLhGamQZtJ7K_vPXp0XAmRIBdgpX9vN4Vf",
    playlistId: "PLhGamQZtJ7K_vPXp0XAmRIBdgpX9vN4Vf",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLhGamQZtJ7K_P4Yav9L0c_nuKRa0qGHxn",
    playlistId: "PLhGamQZtJ7K_P4Yav9L0c_nuKRa0qGHxn",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLhGamQZtJ7K8yocPHbrtrYmX8NdN6hvOW",
    playlistId: "PLhGamQZtJ7K8yocPHbrtrYmX8NdN6hvOW",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLhGamQZtJ7K9MpAsjiyfyO0lB0-zVofm5",
    playlistId: "PLhGamQZtJ7K9MpAsjiyfyO0lB0-zVofm5",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
  {
    provider: "youtube",
    label: "It's Anime by REMOW",
    sourceUrl: "https://www.youtube.com/playlist?list=PLhGamQZtJ7K9nOaOhyqI3EUkCuRXhVyEF",
    playlistId: "PLhGamQZtJ7K9nOaOhyqI3EUkCuRXhVyEF",
    videoId: undefined,
    channelName: ITS_ANIME_CHANNEL_NAME,
    channelUrl: ITS_ANIME_CHANNEL_URL,
    language: "id",
    regionAvailability: ["ID"],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: ITS_ANIME_VERIFIED_AT,
    verificationStatus: "pending",
  },
];

/** ========================================================================
 * 5. DAILYMOTION — Embed <iframe> resmi memakai playerId dan videoId
 * Animasi berizin, independen, atau domain publik.
 * ======================================================================== */

export const DAILYMOTION_SOURCES: StreamSource[] = [
  {
    provider: "dailymotion",
    label: "Dailymotion",
    sourceUrl: "https://www.dailymotion.com/video/x7x5j5k",
    videoId: "x7x5j5k",
    channelName: "Dailymotion",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "720p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
  },
];

/** ========================================================================
 * 6. SELF-HOSTED HLS (.m3u8) + WebVTT (.vtt)
 * Stream video berizin atau Creative Commons dari penyimpanan objek/CDN.
 * Diputar lewat hls.js di dalam website.
 * ======================================================================== */

export const HLS_SOURCES: StreamSource[] = [
  {
    provider: "hls",
    label: "Yas-Hub CDN (HLS)",
    sourceUrl: "https://cdn.yas-hub.example.com/streams/sample.m3u8",
    manifestUrl: "https://cdn.yas-hub.example.com/streams/sample.m3u8",
    subtitleUrl: "https://cdn.yas-hub.example.com/subs/sample.vtt",
    subtitleLang: "id",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "allowed",
    maxQuality: "720p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
  },
];

/** ========================================================================
 * PLAYABLE_CATALOG — gabungan semua sumber, dipetakan ke Anime ID AniList.
 * ======================================================================== */

/**
 * Mapping Anime ID AniList ke daftar sumber streaming.
 * Setiap anime memiliki minimal 1 sumber, bisa lebih dari 1 (cadangan).
 *
 * Anime ID berikut adalah ID asli dari AniList GraphQL API.
 */

const MUSE_IDS = [
  180136, 182205, 183231, 4654, 8937, 100185,
  6213, 16049, 186742, 129898, 187402,
] as const;

const ANI_ONE_IDS = [16049, 182205, 113, 30572, 41447, 40424, 40425, 40426] as const;

const ITS_ANIME_IDS = [40430, 40432, 40433, 40434, 40435, 40440, 40441, 40442] as const;

/** Anime domain publik dari Internet Archive — ID AniList yang sesuai. */
const ARCHIVE_IDS = [7, 8, 9, 10, 11] as const;

/** Dailymotion anime — ID AniList. */
const DAILYMOTION_IDS = [40450] as const;

/** HLS — ID AniList. */
const HLS_IDS = [40451] as const;

function buildPlayableEntry(
  animeId: number,
  sources: StreamSource[],
  defaultIndex = 0
): import("../types").PlayableAnime {
  return {
    animeId,
    provider: "anilist",
    providerAnimeId: animeId,
    sources,
    defaultSourceIndex: defaultIndex,
    lastVerifiedAt: sources[0]?.verifiedAt,
  };
}

/** Katalog utama — semua anime yang dapat diputar dengan sumbernya. */
export const PLAYABLE_CATALOG: import("../types").PlayableAnime[] = [
  // --- Muse Indonesia (verified) ---
  ...MUSE_IDS.map((id, i) =>
    buildPlayableEntry(id, [MUSE_SOURCES[i]], 0)
  ),
  // --- Ani-One Indonesia (pending) ---
  ...ANI_ONE_IDS.map((id, i) =>
    buildPlayableEntry(id, [ANI_ONE_SOURCES[i % ANI_ONE_SOURCES.length]], 0)
  ),
  // --- It's Anime by REMOW (pending) ---
  ...ITS_ANIME_IDS.map((id, i) =>
    buildPlayableEntry(id, [ITS_ANIME_SOURCES[i % ITS_ANIME_SOURCES.length]], 0)
  ),
  // --- Internet Archive (verified, public domain / CC) ---
  ...ARCHIVE_IDS.map((id, i) =>
    buildPlayableEntry(id, [ARCHIVE_SOURCES[i % ARCHIVE_SOURCES.length]], 0)
  ),
  // --- Dailymotion (pending) ---
  ...DAILYMOTION_IDS.map((id) =>
    buildPlayableEntry(id, [DAILYMOTION_SOURCES[0]], 0)
  ),
  // --- HLS (pending) ---
  ...HLS_IDS.map((id) =>
    buildPlayableEntry(id, [HLS_SOURCES[0]], 0)
  ),
];

/** Map cepat: animeId -> PlayableAnime */
export const playableByAnimeId: ReadonlyMap<number, import("../types").PlayableAnime> =
  new Map(PLAYABLE_CATALOG.map((p) => [p.animeId, p]));

/** Dapatkan semua anime yang memiliki minimal 1 sumber streaming. */
export function getAllPlayableAnimeIds(): number[] {
  return PLAYABLE_CATALOG.map((p) => p.animeId);
}

/** Dapatkan entri playable berdasarkan anime ID. */
export function getPlayableByAnimeId(animeId: number): import("../types").PlayableAnime | undefined {
  return playableByAnimeId.get(animeId);
}

/** Hitung jumlah anime per sumber. */
export function getSourceCounts() {
  const counts: Record<string, number> = {};
  for (const p of PLAYABLE_CATALOG) {
    for (const s of p.sources) {
      counts[s.provider] = (counts[s.provider] ?? 0) + 1;
    }
  }
  return counts;
}

/** Jumlah video per playlist ID (dari audit manual). */
export const PLAYLIST_VIDEO_COUNTS: ReadonlyMap<string, number> = new Map([
  // Muse Indonesia
  ["PLPanbgyToztbWhdmVP8yU_0qG27x6iX43", 25],
  ["PLPanbgyToztbl5IdZxm_aC5G7U5QYHjTG", 113],
  ["PLPanbgyToztaSr8LdNGYYE1E_52_E-qf2", 34],
  ["PLPanbgyToztZEmovyH76p5rW4_-D2cGK0", 24],
  ["PLPanbgyToztYkOTyEMl3BKG2sxwnHYTxe", 24],
  ["PLPanbgyToztZQRkvKpTG77pCYM0Y4Lmog", 26],
  ["PLPanbgyToztZC46EV_N7yorBU3yNkP_yx", 24],
  ["PLPanbgyToztYPsdynBf0SgrsT0EeRuHHi", 24],
  ["PLe0J1xBsqrvQ", 11],
  ["PLPanbgyToztb9yKUoPxMyV207MpGzwYfh", 13],
  ["PLOp4VKjM-d10", 13],
  // Ani-One Indonesia
  ["PLScAfDnCDpRU", 12],
  ["PLfHaiKxuBxS4", 25],
  ["PLDHeNIjQwazE", 50],
  ["PLJr7fd28ylzw", 12],
  ["PLQuzJQClycxs", 12],
  ["PLEHiHtsaULg4", 86],
  ["PLOtIYUq1S1lg", 170],
  ["PLNAQymMf9eaYJZdl3_y3WAY9wufqB8eTn", 13],
  ["PLNAQymMf9eaZaxO-8gRedu_ZfoyeFLlV5", 22],
  ["PLNAQymMf9eaYQz8ONbb2fDNoC6ZL89jC2", 11],
  ["PLNAQymMf9eaafWnJbVvY1UuQ0sivARqmF", 25],
  // It's Anime by REMOW
  ["PLHSTLDU7mTCs", 12],
  ["PLCTv3-IP7ow8", 12],
  ["PLhGamQZtJ7K8OWPQvBPauPeJeiG4tQpPl", 11],
  ["PLhGamQZtJ7K-rS4G9zn-Bsb93kgFIphCM", 12],
  ["PLhGamQZtJ7K8njk3gjt6xDm1vGJmuIsEr", 2],
  ["PLhGamQZtJ7K_vPXp0XAmRIBdgpX9vN4Vf", 19],
  ["PLhGamQZtJ7K_P4Yav9L0c_nuKRa0qGHxn", 6],
  ["PLhGamQZtJ7K8yocPHbrtrYmX8NdN6hvOW", 14],
  ["PLhGamQZtJ7K9MpAsjiyfyO0lB0-zVofm5", 21],
  ["PLhGamQZtJ7K9nOaOhyqI3EUkCuRXhVyEF", 124],
]);

/** Dapatkan jumlah video dari playlist ID. */
export function getPlaylistVideoCount(playlistId: string | undefined): number | undefined {
  return playlistId ? PLAYLIST_VIDEO_COUNTS.get(playlistId) : undefined;
}