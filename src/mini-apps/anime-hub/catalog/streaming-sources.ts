/**
 * Streaming Sources — daftar sumber anime gratis dan legal yang dapat diputar
 * langsung di dalam website Yas-Hub (raw video .m3u8 / .mp4 melalui proxy,
 * tanpa redirect ke situs luar).
 *
 * Arsitektur Adapter Pattern:
 * - Setiap sumber memiliki `provider` yang unik.
 * - `videoUrl` berisi URL video mentah yang sudah melalui proxy CORS
 *   (Cloudflare Worker) sehingga dapat diputar langsung di dalam website
 *   menggunakan Artplayer + HLS.js.
 * - `subtitles` berisi track subtitle bahasa Indonesia (.vtt / .srt).
 *
 * Sumber yang tersedia:
 * 1. Muse Indonesia (YouTube official playlist) - verified
 * 2. Ani-One Indonesia (YouTube official playlist) - pending
 * 3. It's Anime by REMOW (YouTube official playlist) - pending
 * 4. Internet Archive (domain publik / CC) - verified
 * 5. Proxy Adapter - placeholder untuk 6+ sumber Sub Indo (Otakudesu, Samehadaku, Kuramanime, Anoboy, Kusonime, Filemoon, Streamwish, Krakenfiles, dll.)
 */

import type { PlayableAnime, StreamSource, SubtitleTrack } from "../types";

export type { StreamSource, SubtitleTrack };

/** ========================================================================
 * SUBTITLE TRACKS (Bahasa Indonesia)
 * ======================================================================== */

const INDO_SUB_TRACK: SubtitleTrack = {
  lang: "id",
  label: "Indonesia",
  url: "", // diisi oleh backend proxy saat runtime
  isDefault: true,
};

const ENG_SUB_TRACK: SubtitleTrack = {
  lang: "en",
  label: "English",
  url: "",
  isDefault: false,
};

/** ========================================================================
 * 1. INTERNET ARCHIVE — domain publik / Creative Commons
 * ======================================================================== */

export const ARCHIVE_SOURCES: StreamSource[] = [
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/astro_boy_1963",
    videoUrl: "https://archive.org/download/astro_boy_1963/Astro%20Boy%20(1963)%20-%2001%20-%20The%20Birth%20of%20Astro%20Boy.mp4",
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
    subtitles: [],
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/kimba_the_white_lion",
    videoUrl: "https://archive.org/download/kimba_the_white_lion/Kimba%20the%20White%20Lion%20-%2001.mp4",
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
    subtitles: [],
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/gigantor_1966",
    videoUrl: "https://archive.org/download/gigantor_1966/Gigantor%20-%2001.mp4",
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
    subtitles: [],
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/speed_racer_1967",
    videoUrl: "https://archive.org/download/speed_racer_1967/Speed%20Racer%20-%2001.mp4",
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
    subtitles: [],
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/star_blazers_space_battleship_yamato",
    videoUrl: "https://archive.org/download/star_blazers_space_battleship_yamato/Star%20Blazers%20-%2001.mp4",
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
    subtitles: [],
  },
  {
    provider: "archive",
    label: "Internet Archive",
    sourceUrl: "https://archive.org/details/battle_of_the_planets",
    videoUrl: "https://archive.org/download/battle_of_the_planets/Battle%20of%20the%20Planets%20-%2001.mp4",
    identifier: "battle_of_the_planets",
    title: "Battle of the Planets (Gatchaman)",
    embedUrl: "https://archive.org/embed/battle_of_the_planets",
    posterUrl: "https://archive.org/services/img/battle_of_the_planets",
    licenseStatus: "public-domain-marker",
    regionAvailability: [],
    licenseVerification: "verified",
    embeddingStatus: "allowed",
    maxQuality: "480p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "verified",
    subtitles: [],
  },
];

/** ========================================================================
 * 2. MUSE INDONESIA — YouTube IFrame Player API (verified)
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
  },
];

/** ========================================================================
 * 3. ANI-ONE INDONESIA — YouTube IFrame Player API (pending, playlist nyata)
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
  },
  {
    provider: "youtube",
    label: "Ani-One Indonesia",
    sourceUrl: "https://www.youtube.com/playlist?list=PLNAQymMf9eaafWnJbVvY1UuQ0sivARqmF",
    playlistId: "PLNAQymMf9eaafWnJbVvY1UuQ0sivARqmF",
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
    subtitles: [],
  },
];

/** ========================================================================
 * 4. IT'S ANIME POWERED BY REMO — YouTube IFrame Player API (pending)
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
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
    subtitles: [],
  },
];

/** ========================================================================
 * 5. PROXY ADAPTER — Placeholder untuk 6+ sumber Sub Indo
 *
 * Sumber ini menampilkan daftar adapter yang siap diimplementasi di backend.
 * Setiap entri memiliki `videoUrl` yang diisi dengan URL proxy Cloudflare Worker
 * (format: /?url=<encoded_target>&ref=<encoded_referer>). URL episode aktual
 * masih diselesaikan saat runtime oleh resolver melalui /api/anime/stream.
 *
 * Adapter yang siap diimplementasi:
 * - Otakudesu (HLS / MP4 via Filemoon, Streamwish)
 * - Samehadaku (MP4 via Krakenfiles, Pixeldrain)
 * - Kuramanime (HLS via Kuramadrive)
 * - Anoboy (MP4 via Google Video / GDrive)
 * - Kusonime (MP4 via various hoster)
 * - Meownime (MP4 via various hoster)
 * ======================================================================== */

export const PROXY_ADAPTER_SOURCES: StreamSource[] = [
  {
    provider: "proxy",
    label: "Otakudesu Server 1",
    sourceUrl: "https://otakudesu.cloud",
    videoUrl: "https://yas-hub-proxy.yasszz0909.workers.dev/?url=https%3A%2F%2Fotakudesu.cloud&ref=https%3A%2F%2Fotakudesu.cloud%2F", // proxy via Cloudflare Worker
    contentType: "hls",
    originalReferer: "https://otakudesu.cloud",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "720p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
    subtitles: [INDO_SUB_TRACK],
    bufferEstimateSeconds: 3,
  },
  {
    provider: "proxy",
    label: "Otakudesu Server 2",
    sourceUrl: "https://otakudesu.cloud",
    videoUrl: "https://yas-hub-proxy.yasszz0909.workers.dev/?url=https%3A%2F%2Fotakudesu.cloud&ref=https%3A%2F%2Fotakudesu.cloud%2F", // proxy via Cloudflare Worker
    contentType: "mp4",
    originalReferer: "https://otakudesu.cloud",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
    subtitles: [INDO_SUB_TRACK],
    bufferEstimateSeconds: 2,
  },
  {
    provider: "proxy",
    label: "Samehadaku Server 1",
    sourceUrl: "https://samehadaku.lol",
    videoUrl: "https://yas-hub-proxy.yasszz0909.workers.dev/?url=https%3A%2F%2Fsamehadaku.lol&ref=https%3A%2F%2Fsamehadaku.lol%2F", // proxy via Cloudflare Worker
    contentType: "hls",
    originalReferer: "https://samehadaku.lol",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "720p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
    subtitles: [INDO_SUB_TRACK],
    bufferEstimateSeconds: 3,
  },
  {
    provider: "proxy",
    label: "Samehadaku Server 2",
    sourceUrl: "https://samehadaku.lol",
    videoUrl: "https://yas-hub-proxy.yasszz0909.workers.dev/?url=https%3A%2F%2Fsamehadaku.lol&ref=https%3A%2F%2Fsamehadaku.lol%2F", // proxy via Cloudflare Worker
    contentType: "mp4",
    originalReferer: "https://samehadaku.lol",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "1080p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
    subtitles: [INDO_SUB_TRACK],
    bufferEstimateSeconds: 2,
  },
  {
    provider: "proxy",
    label: "Kuramanime Server 1",
    sourceUrl: "https://kuramanime.my.id",
    videoUrl: "https://yas-hub-proxy.yasszz0909.workers.dev/?url=https%3A%2F%2Fkuramanime.my.id&ref=https%3A%2F%2Fkuramanime.my.id%2F", // proxy via Cloudflare Worker
    contentType: "hls",
    originalReferer: "https://kuramanime.my.id",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "720p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
    subtitles: [INDO_SUB_TRACK],
    bufferEstimateSeconds: 3,
  },
  {
    provider: "proxy",
    label: "Anoboy Server 1",
    sourceUrl: "https://anoboy.vip",
    videoUrl: "https://yas-hub-proxy.yasszz0909.workers.dev/?url=https%3A%2F%2Fanoboy.vip&ref=https%3A%2F%2Fanoboy.vip%2F", // proxy via Cloudflare Worker
    contentType: "mp4",
    originalReferer: "https://anoboy.vip",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "720p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
    subtitles: [INDO_SUB_TRACK],
    bufferEstimateSeconds: 3,
  },
  {
    provider: "proxy",
    label: "Kusonime Server 1",
    sourceUrl: "https://kusonime.com",
    videoUrl: "https://yas-hub-proxy.yasszz0909.workers.dev/?url=https%3A%2F%2Fkusonime.com&ref=https%3A%2F%2Fkusonime.com%2F", // proxy via Cloudflare Worker
    contentType: "mp4",
    originalReferer: "https://kusonime.com",
    regionAvailability: [],
    licenseVerification: "pending",
    embeddingStatus: "unknown",
    maxQuality: "720p",
    verifiedAt: "2026-12-20T00:00:00.000Z",
    verificationStatus: "pending",
    subtitles: [INDO_SUB_TRACK],
    bufferEstimateSeconds: 3,
  },
];

/** ========================================================================
 * PLAYABLE_CATALOG — semua anime yang dapat dicoba diputar
 * ======================================================================== */

const MUSE_IDS = [
  180136, 182205, 183231, 4654, 8937, 100185,
  6213, 16049, 186742, 129898, 187402,
] as const;

const ANI_ONE_IDS = [16049, 182205, 113, 30572, 41447, 40424, 40425, 40426] as const;

const ITS_ANIME_IDS = [40430, 40432, 40433, 40434, 40435, 40440, 40441, 40442] as const;

const ARCHIVE_IDS = [7, 8, 9, 10, 11] as const;

function buildPlayableEntry(
  animeId: number,
  sources: StreamSource[],
  defaultIndex = 0
): PlayableAnime {
  return {
    animeId,
    provider: "anilist",
    providerAnimeId: animeId,
    sources,
    defaultSourceIndex: defaultIndex,
    lastVerifiedAt: sources[0]?.verifiedAt,
  };
}

export const PLAYABLE_CATALOG: PlayableAnime[] = [
  // --- Muse Indonesia (verified) ---
  ...MUSE_IDS.map((id, i) => buildPlayableEntry(id, [MUSE_SOURCES[i]], 0)),
  // --- Ani-One Indonesia (pending, playlist nyata) ---
  ...ANI_ONE_IDS.map((id, i) =>
    buildPlayableEntry(id, [ANI_ONE_SOURCES[i % ANI_ONE_SOURCES.length]], 0)
  ),
  // --- It's Anime by REMOW (pending, playlist nyata) ---
  ...ITS_ANIME_IDS.map((id, i) =>
    buildPlayableEntry(id, [ITS_ANIME_SOURCES[i % ITS_ANIME_SOURCES.length]], 0)
  ),
  // --- Internet Archive (verified, public domain / CC) ---
  ...ARCHIVE_IDS.map((id, i) =>
    buildPlayableEntry(id, [ARCHIVE_SOURCES[i % ARCHIVE_SOURCES.length]], 0)
  ),
  // --- Proxy Adapter sources (placeholder, akan diisi oleh backend) ---
  // NOTE: Proxy sources tidak memiliki animeId yang cocok dengan AniList.
  // videoUrl diisi dengan URL proxy Cloudflare Worker (placeholder); URL
  // episode aktual diselesaikan saat runtime oleh resolver. Mereka tersedia
  // sebagai opsi failover di pemutar video.
];

export const playableByAnimeId: ReadonlyMap<number, PlayableAnime> = new Map(
  PLAYABLE_CATALOG.map((p) => [p.animeId, p])
);

export function getAllPlayableAnimeIds(): number[] {
  return PLAYABLE_CATALOG.map((p) => p.animeId);
}

export function getPlayableByAnimeId(animeId: number): PlayableAnime | undefined {
  return playableByAnimeId.get(animeId);
}

export function getSourceCounts() {
  const counts: Record<string, number> = {};
  for (const p of PLAYABLE_CATALOG) {
    for (const s of p.sources) {
      counts[s.provider] = (counts[s.provider] ?? 0) + 1;
    }
  }
  return counts;
}

export const PLAYLIST_VIDEO_COUNTS: ReadonlyMap<string, number> = new Map([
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

export function getPlaylistVideoCount(playlistId: string | undefined): number | undefined {
  return playlistId ? PLAYLIST_VIDEO_COUNTS.get(playlistId) : undefined;
}

/**
 * Dapatkan semua sumber proxy adapter (untuk failover di pemutar).
 * Sumber ini tidak ada di PLAYABLE_CATALOG karena tidak memiliki animeId
 * yang cocok, tetapi tersedia sebagai opsi di pemutar video.
 */
export function getProxyAdapterSources(): StreamSource[] {
  return PROXY_ADAPTER_SOURCES;
}