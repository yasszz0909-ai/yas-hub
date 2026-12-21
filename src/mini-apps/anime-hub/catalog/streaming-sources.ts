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

export const RESOLVER_PLAYABLE_IDS = [
  1, 5, 6, 16, 19, 20, 21, 22, 24, 25, 26, 30, 33, 45, 46, 47, 48, 49, 50, 53, 57, 58, 59, 60, 61, 62, 63, 64, 65, 67, 71, 72, 73, 76, 77, 79, 80, 85, 86, 87, 88, 89, 90, 92, 95, 96, 98, 101, 102, 104, 109, 114, 120, 121, 133, 134, 135, 136, 138, 139, 142, 143, 144, 145, 147, 150, 153, 154, 155, 157, 164, 166, 167, 169, 170, 174, 177, 180, 186, 193, 198, 205, 210, 226, 228, 232, 235, 237, 238, 239, 240, 242, 245, 246, 248, 249, 251, 253, 256, 268, 269, 270, 287, 288, 290, 293, 298, 322, 323, 329, 339, 341, 343, 345, 350, 355, 357, 366, 369, 371, 376, 384, 388, 390, 392, 394, 395, 404, 407, 408, 411, 412, 417, 419, 420, 430, 432, 435, 448, 457, 459, 462, 464, 466, 469, 472, 477, 479, 486, 488, 497, 499, 509, 512, 516, 517, 539, 543, 550, 552, 558, 568, 578, 591, 603, 615, 627, 656, 664, 665, 666, 667, 670, 687, 690, 696, 710, 713, 721, 756, 763, 777, 780, 781, 782, 788, 790, 793, 807, 819, 820, 841, 845, 849, 851, 852, 853, 855, 857, 859, 860, 861, 863, 872, 873, 874, 877, 879, 880, 882, 885, 886, 889, 892, 908, 916, 934, 940, 941, 949, 957, 966, 969, 971, 974, 978, 987, 995, 1002, 1004, 1007, 1017, 1033, 1050, 1051, 1065, 1072, 1079, 1087, 1088, 1090, 1132, 1142, 1195, 1210, 1218, 1222, 1238, 1250, 1254, 1281, 1292, 1293, 1303, 1313, 1347, 1351, 1364, 1366, 1367, 1379, 1384, 1412, 1454, 1469, 1470, 1471, 1482, 1488, 1505, 1506, 1519, 1524, 1535, 1536, 1557, 1559, 1562, 1563, 1569, 1571, 1575, 1594, 1604, 1606, 1614, 1642, 1650, 1668, 1669, 1681, 1686, 1690, 1691, 1696, 1698, 1719, 1723, 1726, 1810, 1815, 1818, 1836, 1840, 1842, 1858, 1859, 1888, 1889, 1915, 1943, 1946, 1951, 1953, 1965, 1974, 2001, 2025, 2030, 2034, 2076, 2104, 2116, 2129, 2130, 2131, 2142, 2156, 2159, 2164, 2167, 2171, 2175, 2236, 2246, 2251, 2369, 2390, 2398, 2404, 2418, 2471, 2476, 2494, 2508, 2581, 2594, 2596, 2602, 2608, 2618, 2685, 2775, 2787, 2795, 2800, 2832, 2889, 2904, 2924, 2926, 2961, 2963, 2966, 2986, 2993, 2994, 3001, 3002, 3014, 3016, 3033, 3089, 3091, 3092, 3225, 3226, 3230, 3231, 3297, 3299, 3323, 3359, 3407, 3420, 3455, 3466, 3503, 3572, 3576, 3588, 3603, 3613, 3616, 3652, 3654, 3655, 3667, 3712, 3713, 3759, 3786, 3791, 3841, 3901, 3958, 3972, 4037, 4038, 4063, 4081, 4107, 4151, 4155, 4163, 4177, 4181, 4182, 4186, 4214, 4224, 4246, 4382, 4447, 4477, 4551, 4565, 4581, 4654, 4705, 4719, 4722, 4744, 4789, 4811, 4814, 4835, 4879, 4884, 4896, 4898, 4918, 4938, 4970, 4975, 4981, 4985, 4999, 5028, 5034, 5039, 5040, 5042, 5074, 5081, 5112, 5114, 5118, 5150, 5162, 5163, 5177, 5178, 5220, 5231, 5251, 5252, 5277, 5279, 5300, 5337, 5341, 5342, 5355, 5356, 5420, 5525, 5530, 5593, 5597, 5630, 5667, 5671, 5680, 5682, 5684, 5690, 5760, 5764, 5774, 5781, 5941, 5955, 5958, 5962, 5973, 5978, 5984, 6045, 6064, 6098, 6115, 6127, 6164, 6165, 6166, 6171, 6201, 6203, 6213, 6324, 6336, 6347, 6351, 6361, 6381, 6408, 6421, 6467, 6489, 6512, 6547, 6548, 6572, 6573, 6574, 6594, 6634, 6645, 6682, 6702, 6707, 6746, 6747, 6773, 6791, 6793, 6802, 6811, 6862, 6864, 6880, 6884, 6895, 6896, 6951, 6954, 6956, 6974, 7054, 7088, 7193, 7311, 7334, 7338, 7465, 7588, 7592, 7593, 7596, 7627, 7647, 7651, 7655, 7661, 7674, 7724, 7739, 7768, 7785, 7791, 7817, 7858, 7870, 7902, 8023, 8038, 8086, 8115, 8129, 8142, 8187, 8247, 8277, 8407, 8408, 8410, 8424, 8426, 8449, 8460, 8465, 8475, 8476, 8514, 8525, 8536, 8557, 8624, 8630, 8675, 8676, 8687, 8726, 8740, 8769, 8795, 8841, 8876, 8915, 8917, 8934, 8937, 8985, 9000, 9041, 9047, 9062, 9063, 9074, 9130, 9135, 9136, 9181, 9201, 9203, 9253, 9289, 9330, 9332, 9355, 9366, 9379, 9479, 9510, 9513, 9618, 9656, 9675, 9712, 9734, 9736, 9756, 9776, 9863, 9890, 9919, 9925, 9930, 9963, 9981, 9989, 9996, 10012, 10015, 10020, 10029, 10030, 10049, 10067, 10075, 10079, 10080, 10087, 10110, 10119, 10153, 10155, 10161, 10162, 10165, 10209, 10249, 10259, 10271, 10278, 10294, 10298, 10308, 10330, 10357, 10370, 10372, 10378, 10379, 10396, 10408, 10418, 10444, 10447, 10456, 10460, 10465, 10490, 10491, 10495, 10507, 10521, 10536, 10568, 10578, 10582, 10588, 10611, 10620, 10622, 10638, 10647, 10681, 10711, 10713, 10714, 10717, 10719, 10721, 10739, 10790, 10793, 10794, 10800, 10805, 10808, 10863, 10897, 11013, 11021, 11061, 11077, 11111, 11113, 11179, 11235, 11266, 11285, 11313, 11319, 11371, 11433, 11491, 11499, 11553, 11597, 11617, 11633, 11665, 11701, 11703, 11737, 11739, 11741, 11751, 11757, 11759, 11761, 11763, 11769, 11771, 11783, 11785, 11837, 11843, 11887, 11889, 12029, 12031, 12079, 12117, 12119, 12149, 12175, 12187, 12189, 12281, 12291, 12293, 12355, 12365, 12403, 12413, 12431, 12445, 12461, 12471, 12487, 12503, 12531, 12549, 12565, 12665, 12669, 12673, 12679, 12729, 12783, 12883, 12929, 12967, 13055, 13115, 13125, 13161, 13203, 13261, 13267, 13271, 13331, 13349, 13357, 13367, 13403, 13469, 13535, 13599, 13601, 13655, 13659, 13663, 13667, 13709, 13759, 13767, 13851, 13859, 13939, 14027, 14045, 14075, 14131, 14175, 14189, 14199, 14227, 14237, 14283, 14289, 14293, 14345, 14349, 14397, 14467, 14511, 14527, 14645, 14713, 14719, 14735, 14741, 14749, 14753, 14811, 14813, 14833, 14835, 14893, 14941, 14967, 15005, 15051, 15061, 15117, 15133, 15195, 15201, 15315, 15323, 15377, 15379, 15417, 15437, 15451, 15487, 15565, 15583, 15591, 15605, 15613, 15633, 15689, 15699, 15729, 15751, 15793, 15809, 15811, 15881, 15911, 15927, 15933, 16005, 16009, 16011, 16049, 16067, 16099, 16149, 16157, 16169, 16201, 16241, 16273, 16353, 16355, 16385, 16397, 16419, 16444, 16498, 16512, 16518, 16524, 16592, 16636, 16664, 16668, 16694, 16706, 16732, 16742, 16762, 16866, 16868, 16870, 16894, 16904, 16916, 16918, 17187, 17205, 17247, 17259, 17265, 17389, 17397, 17409, 17513, 17549, 17637, 17651, 17725, 17729, 17741, 17777, 17827, 17831, 17895, 17909, 17949, 18041, 18045, 18055, 18095, 18097, 18119, 18121, 18139, 18153, 18195, 18229, 18245, 18247, 18277, 18295, 18397, 18411, 18429, 18441, 18465, 18507, 18523, 18617, 18619, 18661, 18679, 18689, 18713, 18745, 18753, 18767, 18849, 18857, 18893, 18897, 19023, 19111, 19117, 19123, 19151, 19163, 19191, 19193, 19195, 19199, 19211, 19221, 19319, 19363, 19367, 19369, 19469, 19489, 19581, 19603, 19669, 19685, 19697, 19769, 19775, 19815, 19855, 19951, 20021, 20031, 20035, 20045, 20047, 20053, 20057, 20359, 20442, 20444, 20446, 20447, 20448, 20449, 20451, 20453, 20454, 20455, 20457, 20458, 20462, 20464, 20471, 20473, 20474, 20475, 20479, 20481, 20483, 20485, 20487, 20488, 20490, 20494, 20497, 20503, 20506, 20509, 20510, 20513, 20514, 20515, 20517, 20521, 20526, 20527, 20529, 20531, 20533, 20534, 20537, 20541, 20546, 20553, 20554, 20556, 20560, 20565, 20567, 20571, 20572, 20573, 20574, 20575, 20583, 20588, 20590, 20592, 20593, 20594, 20595, 20596, 20598, 20599, 20600, 20601, 20602, 20603, 20604, 20605, 20606, 20607, 20608, 20609, 20613, 20614, 20617, 20618, 20619, 20623, 20625, 20626, 20627, 20628, 20629, 20630, 20631, 20632, 20634, 20638, 20646, 20652, 20654, 20656, 20657, 20659, 20661, 20663, 20665, 20666, 20668, 20671, 20672, 20678, 20680, 20682, 20686, 20687, 20693, 20694, 20698, 20701, 20704, 20705, 20709, 20710, 20711, 20713, 20714, 20717, 20719, 20722, 20724, 20725, 20726, 20727, 20728, 20733, 20735, 20738, 20739, 20740, 20745, 20746, 20751, 20752, 20753, 20754, 20755, 20757, 20758, 20761, 20763, 20764, 20767, 20768, 20769, 20770, 20771, 20773, 20782, 20785, 20789, 20792, 20793, 20796, 20799, 20801, 20802, 20806, 20807, 20809, 20811, 20812, 20813, 20814, 20817, 20819, 20820, 20824, 20826, 20827, 20829, 20832, 20833, 20837, 20840, 20843, 20850, 20853, 20854, 20869, 20871, 20872, 20876, 20877, 20879, 20880, 20881, 20884, 20895, 20900, 20901, 20912, 20913, 20918, 20919, 20920, 20922, 20923, 20930, 20931, 20932, 20935, 20938, 20946, 20947, 20951, 20953, 20954, 20955, 20958, 20963, 20966, 20979, 20981, 20984, 20986, 20987, 20991, 20992, 20993, 20994, 20995, 20997, 21000, 21001, 21002, 21006, 21007, 21009, 21018, 21031, 21033, 21034, 21038, 21039, 21045, 21046, 21049, 21051, 21055, 21058, 21059, 21064, 21066, 21077, 21085, 21087, 21088, 21092, 21093, 21094, 21098, 21103, 21104, 21110, 21116, 21123, 21127, 21128, 21131, 21132, 21136, 21138, 21155, 21170, 21175, 21177, 21180, 21182, 21184, 21186, 21188, 21190, 21191, 21196, 21201, 21202, 21204, 21214, 21220, 21234, 21235, 21238, 21239, 21241, 21242, 21247, 21249, 21252, 21255, 21256, 21258, 21261, 21262, 21264, 21269, 21275, 21277, 21279, 21281, 21284, 21291, 21292, 21294, 21300, 21306, 21311, 21313, 21316, 21318, 21319, 21320, 21321, 21322, 21326, 21328, 21339, 21340, 21341, 21348, 21349, 21355, 21356, 21357, 21359, 21360, 21361, 21364, 21365, 21366, 21376, 21378, 21380, 21382, 21385, 21386, 21394, 21403, 21404, 21406, 21410, 21416, 21421, 21423, 21424, 21425, 21428, 21439, 21450, 21451, 21455, 21457, 21458, 21459, 21460, 21461, 21470, 21471, 21472, 21476, 21483, 21487, 21489, 21490, 21495, 21496, 21498, 21499, 21500, 21507, 21509, 21516, 21517, 21518, 21519, 21520, 21540, 21560, 21563, 21565, 21568, 21573, 21574, 21578, 21584, 21585, 21586, 21595, 21596, 21597, 21599, 21609, 21610, 21611, 21613, 21626, 21627, 21631, 21637, 21638, 21640, 21643, 21646, 21647, 21649, 21650, 21651, 21659, 21660, 21662, 21665, 21672, 21673, 21676, 21679, 21683, 21684, 21685, 21686, 21691, 21695, 21696, 21699, 21700, 21701, 21702, 21703, 21708, 21709, 21710, 21711, 21712, 21713, 21715, 21726, 21731, 21732, 21733, 21744, 21745, 21748, 21751, 21753, 21764, 21765, 21769, 21771, 21772, 21776, 21777, 21786, 21787, 21788, 21795, 21799, 21800, 21804, 21813, 21815, 21818, 21823, 21825, 21827, 21830, 21831, 21836, 21838, 21840, 21851, 21852, 21853, 21856, 21857, 21858, 21860, 21862, 21871, 21875, 21878, 21887, 21891, 21893, 87435, 87486, 87496, 87504, 87505, 87517, 97590, 97591, 97592, 97609, 97616, 97617, 97625, 97636, 97642, 97643, 97663, 97665, 97667, 97668, 97669, 97673, 97682, 97716, 97730, 97731, 97734, 97766, 97767, 97768, 97821, 97832, 97833, 97857, 97863, 97873, 97874, 97875, 97880, 97881, 97886, 97888, 97903, 97907, 97908, 97917, 97918, 97922, 97932, 97936, 97938, 97940, 97962, 97979, 97980, 97983, 97984, 97986, 97988, 97995, 97996, 98005, 98031, 98033, 98035, 98060, 98073, 98202, 98205, 98231, 98240, 98249, 98251, 98291, 98292, 98310, 98314, 98320, 98338, 98349, 98384, 98385, 98402, 98425, 98436, 98437, 98439, 98443, 98444, 98448, 98460, 98473, 98478, 98491, 98497, 98502, 98503, 98505, 98506, 98512, 98513, 98514, 98515, 98519, 98524, 98529, 98565, 98572, 98574, 98575, 98580, 98595, 98596, 98603, 98607, 98629, 98630, 98631, 98635, 98657, 98658, 98659, 98662, 98663, 98693, 98702, 98703, 98704, 98707, 98747, 98778, 98779, 98784, 98820, 98856, 98860, 98861, 98866, 98874, 98876, 98878, 98885, 98951, 99000, 99054, 99131, 99147, 99148, 99200, 99255, 99263, 99363, 99366, 99394, 99412, 99420, 99423, 99424, 99426, 99468, 99470, 99483, 99507, 99531, 99539, 99569, 99578, 99586, 99629, 99634, 99637, 99672, 99693, 99699, 99707, 99720, 99725, 99726, 99730, 99734, 99748, 99749, 99796, 99807, 99935, 99938, 99940, 100009, 100010, 100049, 100077, 100085, 100112, 100133, 100166, 100168, 100179, 100181, 100182, 100183, 100185, 100226, 100227, 100240, 100245, 100268, 100283, 100294, 100298, 100305, 100306, 100382, 100388, 100401, 100402, 100432, 100451, 100465, 100500, 100518, 100526, 100532, 100556, 100569, 100643, 100644, 100645, 100653, 100663, 100665, 100668, 100673, 100675, 100684, 100714, 100715, 100722, 100745, 100749, 100773, 100780, 100784, 100811, 100815, 100876, 100878, 100891, 100922, 100957, 100977, 100978, 100990, 101001, 101004, 101013, 101014, 101016, 101024, 101044, 101090, 101102, 101117, 101165, 101166, 101167, 101168, 101206, 101213, 101215, 101227, 101231, 101239, 101261, 101280, 101281, 101283, 101289, 101291, 101292, 101310, 101313, 101316, 101318, 101338, 101340, 101343, 101344, 101347, 101348, 101349, 101350, 101351, 101359, 101360, 101361, 101367, 101368, 101371, 101379, 101382, 101386, 101410, 101426, 101432, 101474, 101478, 101501, 101505, 101506, 101547, 101554, 101571, 101573, 101574, 101595, 101597, 101609, 101610, 101634, 101695, 101759, 101773, 101814, 101844, 101903, 101915, 101920, 101921, 101922, 101924, 101925, 101930, 101970, 101972, 101992, 102064, 102090, 102167, 102351, 102352, 102425, 102436, 102449, 102498, 102499, 102508, 102680, 102832, 102882, 102883, 102926, 102939, 102949, 102969, 102976, 102977, 102997, 103000, 103047, 103049, 103118, 103119, 103139, 103222, 103223, 103237, 103275, 103301, 103302, 103303, 103555, 103572, 103631, 103632, 103638, 103735, 103871, 103874, 103900, 104051, 104052, 104077, 104115, 104147, 104159, 104175, 104198, 104199, 104243, 104252, 104276, 104278, 104307, 104325, 104368, 104371, 104372, 104391, 104454, 104458, 104459, 104460, 104461, 104462, 104463, 104530, 104578, 104647, 104674, 104679, 104722, 104723, 104745, 104937, 104979, 104989, 105018, 105074, 105081, 105143, 105156, 105190, 105200, 105228, 105310, 105333, 105334, 105401, 105595, 105749, 105807, 105914, 105928, 105931, 105932, 105989, 106051, 106154, 106169, 106206, 106239, 106240, 106319, 106479, 106494, 106495, 106509, 106862, 106863, 106893, 106918, 106967, 107012, 107067, 107068, 107069, 107138, 107201, 107202, 107203, 107208, 107226, 107263, 107294, 107313, 107339, 107346, 107351, 107418, 107420, 107490, 107622, 107651, 107660, 107663, 107672, 107693, 107717, 107743, 107871, 107876, 107912, 107956, 107961, 108040, 108092, 108111, 108147, 108241, 108260, 108266, 108267, 108268, 108307, 108353, 108358, 108388, 108430, 108450, 108463, 108465, 108478, 108489, 108511, 108522, 108553, 108577, 108581, 108617, 108623, 108628, 108629, 108631, 108632, 108713, 108714, 108725, 108759, 108891, 108928, 108941, 108942, 108945, 108981, 108987, 108992, 109019, 109020, 109089, 109217, 109261, 109287, 109298, 109321, 109403, 109492, 109562, 109616, 109731, 109856, 109946, 109963, 109964, 110028, 110088, 110130, 110178, 110200, 110229, 110277, 110287, 110349, 110350, 110353, 110355, 110371, 110445, 110446, 110458, 110464, 110547, 110733, 110789, 110810, 110851, 111048, 111131, 111145, 111314, 111321, 111322, 111323, 111324, 111428, 111500, 111501, 111729, 111733, 111734, 111762, 111790, 111852, 111944, 111951, 112033, 112124, 112125, 112151, 112293, 112296, 112300, 112301, 112323, 112324, 112353, 112376, 112443, 112444, 112479, 112608, 112609, 112641, 112649, 112667, 112716, 112719, 112802, 112803, 112818, 113024, 113108, 113231, 113286, 113290, 113311, 113359, 113397, 113415, 113418, 113428, 113538, 113596, 113653, 113692, 113693, 113717, 113813, 113814, 113917, 113924, 113936, 113970, 113971, 114043, 114065, 114085, 114087, 114099, 114108, 114121, 114124, 114194, 114232, 114236, 114301, 114302, 114307, 114308, 114340, 114411, 114446, 114473, 114535, 114555, 114622, 114745, 114811, 114840, 114862, 114888, 114979, 114981, 115113, 115183, 115230, 115740, 115800, 116005, 116006, 116147, 116173, 116226, 116242, 116267, 116287, 116338, 116566, 116588, 116589, 116605, 116673, 116674, 116741, 116742, 116752, 116867, 117002, 117074, 117085, 117193, 117196, 117343, 117448, 117496, 117533, 117556, 117612, 117696, 117755, 117757, 117989, 118103, 118375, 118390, 118419, 119113, 119321, 119661, 119675, 119683, 119941, 119947, 120046, 120120, 120150, 120193, 120209, 120220, 120257, 120343, 120377, 120608, 120646, 120697, 120859, 120892, 121176, 121467, 122052, 122137, 122148, 122348, 122434, 122441, 122508, 122575, 122585, 122671, 122807, 122808, 123330, 123494, 123752, 123769, 123779, 123802, 123899, 123901, 124032, 124080, 124115, 124131, 124132, 124153, 124194, 124195, 124223, 124395, 124410, 124612, 124641, 124675, 124756, 124786, 124845, 124858, 125038, 125124, 125206, 125367, 125428, 125446, 125682, 125839, 125868, 125869, 126016, 126047, 126192, 126213, 126288, 126357, 126529, 126546, 126659, 126790, 126791, 126793, 126830, 126897, 127050, 127227, 127230, 127366, 127368, 127371, 127399, 127400, 127401, 127412, 127549, 127550, 127688, 127720, 127911, 128034, 128207, 128223, 128399, 128545, 128546, 128547, 128643, 128705, 128712, 128715, 128740, 128757, 128828, 128893, 129068, 129188, 129190, 129191, 129192, 129193, 129195, 129196, 129201, 129277, 129386, 129664, 129759, 129814, 129874, 129898, 130003, 130166, 130298, 130319, 130549, 130586, 130588, 130591, 130592, 130696, 130706, 130997, 131005, 131019, 131083, 131149, 131150, 131182, 131264, 131516, 131518, 131520, 131548, 131565, 131584, 131646, 131680, 131681, 131773, 131863, 131878, 131912, 131930, 131942, 132010, 132052, 132071, 132096, 132126, 132171, 132351, 132405, 132420, 132456, 132467, 132473, 132474, 132525, 132526, 132528, 132532, 132806, 133007, 133124, 133175, 133412, 133844, 133845, 133891, 133898, 133965, 134120, 134131, 134252, 134732, 135102, 135136, 135384, 135643, 135778, 135806, 135865, 136064, 136080, 136150, 136192, 136226, 136263, 136344, 136428, 136430, 136435, 136436, 136707, 136804, 136829, 136880, 136934, 136947, 137227, 137281, 137312, 137337, 137612, 137633, 137726, 137735, 137804, 137819, 137822, 137908, 137909, 138056, 138060, 138424, 138452, 138459, 138565, 138700, 138714, 138788, 138882, 139092, 139093, 139095, 139274, 139303, 139310, 139311, 139369, 139435, 139449, 139498, 139518, 139586, 139587, 139606, 139630, 139643, 139648, 139754, 139804, 139820, 139821, 139825, 140291, 140350, 140439, 140457, 140499, 140501, 140502, 140596, 140642, 140643, 140660, 140700, 140753, 140754, 140830, 140960, 141014, 141182, 141208, 141212, 141249, 141350, 141351, 141352, 141391, 141534, 141774, 141785, 141821, 141852, 141879, 141911, 141949, 142074, 142193, 142329, 142343, 142455, 142598, 142599, 142666, 142701, 142838, 142849, 142853, 142877, 142914, 142984, 143064, 143080, 143085, 143103, 143200, 143270, 143271, 143277, 143327, 143337, 143338, 143417, 143598, 143653, 143846, 143866, 144092, 144144, 144176, 144323, 144533, 144553, 144677, 144932, 145064, 145139, 145140, 145260, 145545, 145560, 145604, 145608, 145665, 145728, 145739, 145740, 145815, 146065, 146066, 146206, 146210, 146233, 146234, 146323, 146346, 146475, 146493, 146503, 146625, 146637, 146638, 146646, 146650, 146676, 146722, 146836, 146850, 146867, 146921, 146922, 146953, 146954, 146962, 146984, 147103, 147105, 147369, 147463, 147571, 147642, 147850, 147864, 147885, 148048, 148098, 148109, 148116, 148465, 148862, 148969, 149028, 149073, 149118, 149326, 149874, 149883, 149939, 150075, 150077, 150078, 150672, 150695, 150957, 150972, 151040, 151117, 151189, 151252, 151300, 151379, 151380, 151384, 151513, 151514, 151606, 151639, 151679, 151799, 151801, 151806, 151807, 151847, 151970, 152072, 152137, 152523, 152677, 152681, 152682, 152802, 153152, 153288, 153332, 153339, 153360, 153406, 153452, 153518, 153554, 153629, 153676, 153687, 153800, 153818, 153841, 153845, 154064, 154116, 154214, 154364, 154384, 154391, 154412, 154454, 154459, 154473, 154587, 154643, 154673, 154692, 154745, 154765, 154768, 154963, 154965, 154967, 154982, 155011, 155070, 155089, 155158, 155168, 155202, 155211, 155227, 155389, 155418, 155419, 155502, 155527, 155645, 155657, 155730, 155783, 155838, 155890, 155907, 155908, 155963, 155982, 156001, 156023, 156039, 156040, 156067, 156092, 156110, 156111, 156131, 156184, 156395, 156415, 156631, 156632, 156822, 156841, 156854, 156891, 156896, 157198, 157295, 157371, 157397, 157765, 157960, 157965, 158028, 158036, 158166, 158417, 158530, 158559, 158704, 158709, 158791, 158895, 158898, 158926, 158927, 158931, 159039, 159042, 159074, 159309, 159322, 159483, 159559, 159807, 159808, 159831, 159926, 160090, 160181, 160188, 160275, 160389, 160442, 160447, 160488, 160515, 160589, 160803, 160900, 161364, 161410, 161476, 161645, 161802, 161923, 161964, 161992, 162002, 162144, 162291, 162669, 162670, 162694, 162780, 162785, 162803, 162804, 162890, 162893, 162896, 162983, 162985, 162987, 163076, 163077, 163078, 163079, 163132, 163133, 163134, 163135, 163137, 163139, 163142, 163144, 163146, 163147, 163151, 163205, 163263, 163270, 163292, 163327, 163329, 163542, 163571, 163623, 164117, 164172, 164212, 164244, 164299, 164312, 164702, 165056, 165070, 165171, 165253, 165254, 165314, 165445, 165523, 165530, 165598, 165790, 165855, 166104, 166216, 166240, 166372, 166442, 166452, 166457, 166477, 166521, 166522, 166527, 166531, 166610, 166611, 166613, 166617, 166699, 166710, 166715, 166794, 166828, 166873, 166896, 166910, 167087, 167141, 167142, 167143, 167144, 167146, 167151, 167152, 167336, 167419, 167486, 167927, 167984, 167991, 168013, 168138, 168139, 168194, 168345, 168374, 168500, 168537, 168623, 168872, 169258, 169295, 169315, 169362, 169402, 169417, 169420, 169440, 169441, 169559, 169579, 169580, 169581, 169582, 169583, 169584, 169692, 169755, 169927, 169931, 169935, 169969, 170019, 170068, 170083, 170110, 170113, 170130, 170221, 170468, 170503, 170577, 170604, 170695, 170732, 170890, 170891, 170892, 170893, 170916, 170935, 170938, 170942, 171018, 171025, 171026, 171031, 171038, 171040, 171046, 171099, 171110, 171115, 171400, 171457, 171545, 171627, 171630, 171637, 171642, 171748, 171952, 172019, 172190, 172192, 172355, 172416, 172420, 172439, 172453, 172463, 173172, 173263, 173295, 173523, 173533, 173584, 173692, 173693, 173694, 173780, 174043, 174044, 174070, 174576, 174596, 174653, 174654, 174802, 174914, 175019, 175198, 175199, 175409, 175422, 175443, 175450, 175868, 175872, 175914, 175977, 176053, 176063, 176158, 176234, 176246, 176273, 176276, 176287, 176292, 176298, 176301, 176311, 176314, 176370, 176496, 176508, 176509, 176642, 176660, 176702, 177104, 177120, 177159, 177175, 177191, 177271, 177385, 177474, 177476, 177501, 177506, 177552, 177580, 177634, 177637, 177679, 177689, 177704, 177709, 177761, 177814, 177937, 178005, 178022, 178025, 178031, 178046, 178083, 178090, 178100, 178312, 178433, 178434, 178462, 178467, 178495, 178533, 178548, 178550, 178675, 178680, 178701, 178707, 178754, 178781, 178788, 178789, 178868, 178869, 178886, 179054, 179062, 179297, 179302, 179344, 179678, 179689, 179694, 179696, 179813, 179828, 179852, 179874, 179878, 179879, 179885, 179919, 179930, 179950, 179955, 179965, 179966, 179979, 179981, 179992, 179998, 180052, 180082, 180136, 180292, 180332, 180367, 180425, 180436, 180516, 180523, 180675, 180745, 180746, 180794, 180812, 180825, 180894, 180929, 181078, 181182, 181244, 181443, 181444, 181447, 181641, 181839, 181841, 181951, 182060, 182158, 182205, 182206, 182255, 182300, 182309, 182317, 182469, 182483, 182544, 182578, 182587, 182616, 182771, 182814, 182896, 183127, 183133, 183161, 183270, 183274, 183275, 183291, 183385, 183423, 183660, 183965, 183984, 184034, 184072, 184237, 184279, 184321, 184322, 184356, 184492, 184575, 184591, 184639, 184694, 184951, 184989, 185116, 185211, 185213, 185262, 185407, 185514, 185515, 185519, 185542, 185543, 185544, 185575, 185657, 185660, 185736, 185753, 185756, 185773, 185801, 185857, 185874, 185875, 185880, 185939, 185993, 186052, 186161, 186190, 186333, 186497, 186524, 186541, 186561, 186621, 186712, 186742, 186743, 186744, 186794, 186863, 186914, 186920, 187260, 187261, 187264, 187267, 187316, 187331, 187387, 187402, 187464, 187538, 187663, 187869, 187892, 187901, 187921, 187924, 187940, 187941, 187942, 187989, 188035, 188139, 188388, 188487, 188892, 189046, 189117, 189123, 189137, 189275, 189326, 189565, 189796, 189987, 190054, 190143, 190244, 190327, 190569, 190704, 190840, 191205, 191656, 191718, 191788, 192261, 192507, 192800, 192808, 192809, 193968, 194028, 194219, 194317, 194393, 194447, 194742, 194829, 194884, 195153, 195200, 195201, 195209, 195240, 195268, 195322, 195333, 195448, 195494, 195496, 195515, 195516, 195518, 195539, 195571, 195600, 195604, 195734, 196012, 196029, 196144, 196187, 196218, 196219, 196222, 196356, 196840, 196935, 196974, 197474, 197715, 197731, 197754, 197824, 197868, 198113, 198188, 198373, 198374, 198376, 198409, 198692, 198709, 198727, 198939, 198946, 198966, 199007, 199029, 199066, 199111, 199112, 199152, 199185, 199217, 199221, 199340, 199342, 199404, 199408, 199547, 199588, 199748, 199793, 200294, 200455, 200578, 200637, 200769, 200927, 200929, 201388, 201514, 201817, 201903, 202102, 202250, 202269, 202381, 202955, 202985, 203473, 203490, 204011, 204066, 204293, 204356, 204362, 204363, 204389, 204429, 204431, 204466, 204604, 204650, 204738, 204747, 205081, 205432, 205896, 205909, 206401, 206521, 206814, 206914, 206949, 206951, 207141, 207191, 207327, 207329, 207385, 207674, 207809, 208044, 208754, 208766, 209219, 209247, 209499, 209502, 209504, 209669, 209670, 209762, 209827, 209872, 209895, 209939, 209961, 209963, 209980, 209983, 209984, 210031, 210032, 210234, 210483, 211304, 211308, 211495, 211711, 211778, 211877, 212503, 212618, 212799, 212888, 213360, 213477, 213656, 213657, 213702, 213752, 213805, 213846, 213860, 217013, 217070, 217136, 217331, 217434, 218099, 219714, 219904, 221347,
] as const;
export const RESOLVER_VERIFIED_IDS = [
  1, 5, 6, 16, 19, 20, 21, 22, 24, 25, 26, 30, 33, 45, 46, 47, 48, 49, 50, 53, 57, 58, 59, 60, 61, 62, 63, 64, 65, 67, 71, 72, 73, 76, 77, 79, 80, 85, 86, 87, 88, 89, 90, 92, 95, 96, 98, 101, 102, 104, 109, 114, 120, 121, 133, 134, 135, 136, 138, 139, 142, 143, 144, 145, 147, 150, 153, 154, 155, 157, 164, 166, 167, 169, 170, 174, 177, 180, 186, 193, 198, 205, 210, 226, 228, 232, 235, 237, 238, 239, 240, 242, 245, 246, 248, 249, 251, 253, 256, 268, 269, 270, 287, 288, 290, 293, 298, 322, 323, 329, 339, 341, 343, 345, 350, 355, 357, 366, 369, 371, 376, 384, 388, 390, 392, 394, 395, 404, 407, 408, 411, 412, 417, 419, 420, 430, 432, 435, 448, 457, 459, 462, 464, 466, 469, 472, 477, 479, 486, 488, 497, 499, 509, 512, 516, 517, 539, 543, 550, 552, 558, 568, 578, 591, 603, 615, 627, 656, 664, 665, 666, 667, 670, 687, 690, 696, 710, 713, 721, 756, 763, 777, 780, 781, 782, 788, 790, 793, 807, 819, 820, 841, 845, 849, 851, 852, 853, 855, 857, 859, 860, 861, 863, 872, 873, 874, 877, 879, 880, 882, 885, 886, 889, 892, 908, 916, 934, 940, 941, 949, 957, 966, 969, 971, 974, 978, 987, 995, 1002, 1004, 1007, 1017, 1033, 1050, 1051, 1065, 1072, 1079, 1087, 1088, 1090, 1132, 1142, 1195, 1210, 1218, 1222, 1238, 1250, 1254, 1281, 1292, 1293, 1303, 1313, 1347, 1351, 1364, 1366, 1367, 1379, 1384, 1412, 1454, 1469, 1470, 1471, 1482, 1488, 1505, 1506, 1519, 1524, 1535, 1536, 1557, 1559, 1562, 1563, 1569, 1571, 1575, 1594, 1604, 1606, 1614, 1642, 1650, 1668, 1669, 1681, 1686, 1690, 1691, 1696, 1698, 1719, 1723, 1726, 1810, 1815, 1818, 1836, 1840, 1842, 1858, 1859, 1888, 1889, 1915, 1943, 1946, 1951, 1953, 1965, 1974, 2001, 2025, 2030, 2034, 2076, 2104, 2116, 2129, 2130, 2131, 2142, 2156, 2159, 2164, 2167, 2171, 2175, 2236, 2246, 2251, 2369, 2390, 2398, 2404, 2418, 2471, 2476, 2494, 2508, 2581, 2594, 2596, 2602, 2608, 2618, 2685, 2775, 2787, 2795, 2800, 2832, 2889, 2904, 2924, 2926, 2961, 2963, 2966, 2986, 2993, 2994, 3001, 3002, 3014, 3016, 3033, 3089, 3091, 3092, 3225, 3226, 3230, 3231, 3297, 3299, 3323, 3359, 3407, 3420, 3455, 3466, 3503, 3572, 3576, 3588, 3603, 3613, 3616, 3652, 3654, 3655, 3667, 3712, 3713, 3759, 3786, 3791, 3841, 3901, 3958, 3972, 4037, 4038, 4063, 4081, 4107, 4151, 4155, 4163, 4177, 4181, 4182, 4186, 4214, 4224, 4246, 4382, 4447, 4477, 4551, 4565, 4581, 4654, 4705, 4719, 4722, 4744, 4789, 4811, 4814, 4835, 4879, 4884, 4896, 4898, 4918, 4938, 4970, 4975, 4981, 4985, 4999, 5028, 5034, 5039, 5040, 5042, 5074, 5081, 5112, 5114, 5118, 5150, 5162, 5163, 5177, 5178, 5220, 5231, 5251, 5252, 5277, 5279, 5300, 5337, 5341, 5342, 5355, 5356, 5420, 5525, 5530, 5593, 5597, 5630, 5667, 5671, 5680, 5682, 5684, 5690, 5760, 5764, 5774, 5781, 5941, 5955, 5958, 5962, 5973, 5978, 5984, 6045, 6064, 6098, 6115, 6127, 6164, 6165, 6166, 6171, 6201, 6203, 6213, 6324, 6336, 6347, 6351, 6361, 6381, 6408, 6421, 6467, 6489, 6512, 6547, 6548, 6572, 6573, 6574, 6594, 6634, 6645, 6682, 6702, 6707, 6746, 6747, 6773, 6791, 6793, 6802, 6811, 6862, 6864, 6880, 6884, 6895, 6896, 6951, 6954, 6956, 6974, 7054, 7088, 7193, 7311, 7334, 7338, 7465, 7588, 7592, 7593, 7596, 7627, 7647, 7651, 7655, 7661, 7674, 7724, 7739, 7768, 7785, 7791, 7817, 7858, 7870, 7902, 8023, 8038, 8086, 8115, 8129, 8142, 8187, 8247, 8277, 8407, 8408, 8410, 8424, 8426, 8449, 8460, 8465, 8475, 8476, 8514, 8525, 8536, 8557, 8624, 8630, 8675, 8676, 8687, 8726, 8740, 8769, 8795, 8841, 8876, 8915, 8917, 8934, 8937, 8985, 9000, 9041, 9047, 9062, 9063, 9074, 9130, 9135, 9136, 9181, 9201, 9203, 9253, 9289, 9330, 9332, 9355, 9366, 9379, 9479, 9510, 9513, 9618, 9656, 9675, 9712, 9734, 9736, 9756, 9776, 9863, 9890, 9919, 9925, 9930, 9963, 9981, 9989, 9996, 10012, 10015, 10020, 10029, 10030, 10049, 10067, 10075, 10079, 10080, 10087, 10110, 10119, 10153, 10155, 10161, 10162, 10165, 10209, 10249, 10259, 10271, 10278, 10294, 10298, 10308, 10330, 10357, 10370, 10372, 10378, 10379, 10396, 10408, 10418, 10444, 10447, 10456, 10460, 10465, 10490, 10491, 10495, 10507, 10521, 10536, 10568, 10578, 10582, 10588, 10611, 10620, 10622, 10638, 10647, 10681, 10711, 10713, 10714, 10717, 10719, 10721, 10739, 10790, 10793, 10794, 10800, 10805, 10808, 10863, 10897, 11013, 11021, 11061, 11077, 11111, 11113, 11179, 11235, 11266, 11285, 11313, 11319, 11371, 11433, 11491, 11499, 11553, 11597, 11617, 11633, 11665, 11701, 11703, 11737, 11739, 11741, 11751, 11757, 11759, 11761, 11763, 11769, 11771, 11783, 11785, 11837, 11843, 11887, 11889, 12029, 12031, 12079, 12117, 12119, 12149, 12175, 12187, 12189, 12281, 12291, 12293, 12355, 12365, 12403, 12413, 12431, 12445, 12461, 12471, 12487, 12503, 12531, 12549, 12565, 12665, 12669, 12673, 12679, 12729, 12783, 12883, 12929, 12967, 13055, 13115, 13125, 13161, 13203, 13261, 13267, 13271, 13331, 13349, 13357, 13367, 13403, 13469, 13535, 13599, 13601, 13655, 13659, 13663, 13667, 13709, 13759, 13767, 13851, 13859, 13939, 14027, 14045, 14075, 14131, 14175, 14189, 14199, 14227, 14237, 14283, 14289, 14293, 14345, 14349, 14397, 14467, 14511, 14527, 14645, 14713, 14719, 14735, 14741, 14749, 14753, 14811, 14813, 14833, 14835, 14893, 14941, 14967, 15005, 15051, 15061, 15117, 15133, 15195, 15201, 15315, 15323, 15377, 15379, 15417, 15437, 15451, 15487, 15565, 15583, 15591, 15605, 15613, 15633, 15689, 15699, 15729, 15751, 15793, 15809, 15811, 15881, 15911, 15927, 15933, 16005, 16009, 16011, 16049, 16067, 16099, 16149, 16157, 16169, 16201, 16241, 16273, 16353, 16355, 16385, 16397, 16419, 16444, 16498, 16512, 16518, 16524, 16592, 16636, 16664, 16668, 16694, 16706, 16732, 16742, 16762, 16866, 16868, 16870, 16894, 16904, 16916, 16918, 17187, 17205, 17247, 17259, 17265, 17389, 17397, 17409, 17513, 17549, 17637, 17651, 17725, 17729, 17741, 17777, 17827, 17831, 17895, 17909, 17949, 18041, 18045, 18055, 18095, 18097, 18119, 18121, 18139, 18153, 18195, 18229, 18245, 18247, 18277, 18295, 18397, 18411, 18429, 18441, 18465, 18507, 18523, 18617, 18619, 18661, 18679, 18689, 18713, 18745, 18753, 18767, 18849, 18857, 18893, 18897, 19023, 19111, 19117, 19123, 19151, 19163, 19191, 19193, 19195, 19199, 19211, 19221, 19319, 19363, 19367, 19369, 19469, 19489, 19581, 19603, 19669, 19685, 19697, 19769, 19775, 19815, 19855, 19951, 20021, 20031, 20035, 20045, 20047, 20053, 20057, 20359, 20442, 20444, 20446, 20447, 20448, 20449, 20451, 20453, 20454, 20455, 20457, 20458, 20462, 20464, 20471, 20473, 20474, 20475, 20479, 20481, 20483, 20485, 20487, 20488, 20490, 20494, 20497, 20503, 20506, 20509, 20510, 20513, 20514, 20515, 20517, 20521, 20526, 20527, 20529, 20531, 20533, 20534, 20537, 20541, 20546, 20553, 20554, 20556, 20560, 20565, 20567, 20571, 20572, 20573, 20574, 20575, 20583, 20588, 20590, 20592, 20593, 20594, 20595, 20596, 20598, 20599, 20600, 20601, 20602, 20603, 20604, 20605, 20606, 20607, 20608, 20609, 20613, 20614, 20617, 20618, 20619, 20623, 20625, 20626, 20627, 20628, 20629, 20630, 20631, 20632, 20634, 20638, 20646, 20652, 20654, 20656, 20657, 20659, 20661, 20663, 20665, 20666, 20668, 20671, 20672, 20678, 20680, 20682, 20686, 20687, 20693, 20694, 20698, 20701, 20704, 20705, 20709, 20710, 20711, 20713, 20714, 20717, 20719, 20722, 20724, 20725, 20726, 20727, 20728, 20733, 20735, 20738, 20739, 20740, 20745, 20746, 20751, 20752, 20753, 20754, 20755, 20757, 20758, 20761, 20763, 20764, 20767, 20768, 20769, 20770, 20771, 20773, 20782, 20785, 20789, 20792, 20793, 20796, 20799, 20801, 20802, 20806, 20807, 20809, 20811, 20812, 20813, 20814, 20817, 20819, 20820, 20824, 20826, 20827, 20829, 20832, 20833, 20837, 20840, 20843, 20850, 20853, 20854, 20869, 20871, 20872, 20876, 20877, 20879, 20880, 20881, 20884, 20895, 20900, 20901, 20912, 20913, 20918, 20919, 20920, 20922, 20923, 20930, 20931, 20932, 20935, 20938, 20946, 20947, 20951, 20953, 20954, 20955, 20958, 20963, 20966, 20979, 20981, 20984, 20986, 20987, 20991, 20992, 20993, 20994, 20995, 20997, 21000, 21001, 21002, 21006, 21007, 21009, 21018, 21031, 21033, 21034, 21038, 21039, 21045, 21046, 21049, 21051, 21055, 21058, 21059, 21064, 21066, 21077, 21085, 21087, 21088, 21092, 21093, 21094, 21098, 21103, 21104, 21110, 21116, 21123, 21127, 21128, 21131, 21132, 21136, 21138, 21155, 21170, 21175, 21177, 21180, 21182, 21184, 21186, 21188, 21190, 21191, 21196, 21201, 21202, 21204, 21214, 21220, 21234, 21235, 21238, 21239, 21241, 21242, 21247, 21249, 21252, 21255, 21256, 21258, 21261, 21262, 21264, 21269, 21275, 21277, 21279, 21281, 21284, 21291, 21292, 21294, 21300, 21306, 21311, 21313, 21316, 21318, 21319, 21320, 21321, 21322, 21326, 21328, 21339, 21340, 21341, 21348, 21349, 21355, 21356, 21357, 21359, 21360, 21361, 21364, 21365, 21366, 21376, 21378, 21380, 21382, 21385, 21386, 21394, 21403, 21404, 21406, 21410, 21416, 21421, 21423, 21424, 21425, 21428, 21439, 21450, 21451, 21455, 21457, 21458, 21459, 21460, 21461, 21470, 21471, 21472, 21476, 21483, 21487, 21489, 21490, 21495, 21496, 21498, 21499, 21500, 21507, 21509, 21516, 21517, 21518, 21519, 21520, 21540, 21560, 21563, 21565, 21568, 21573, 21574, 21578, 21584, 21585, 21586, 21595, 21596, 21597, 21599, 21609, 21610, 21611, 21613, 21626, 21627, 21631, 21637, 21638, 21640, 21643, 21646, 21647, 21649, 21650, 21651, 21659, 21660, 21662, 21665, 21672, 21673, 21676, 21679, 21683, 21684, 21685, 21686, 21691, 21695, 21696, 21699, 21700, 21701, 21702, 21703, 21708, 21709, 21710, 21711, 21712, 21713, 21715, 21726, 21731, 21732, 21733, 21744, 21745, 21748, 21751, 21753, 21764, 21765, 21769, 21771, 21772, 21776, 21777, 21786, 21787, 21788, 21795, 21799, 21800, 21804, 21813, 21815, 21818, 21823, 21825, 21827, 21830, 21831, 21836, 21838, 21840, 21851, 21852, 21853, 21856, 21857, 21858, 21860, 21862, 21871, 21875, 21878, 21887, 21891, 21893, 87435, 87486, 87496, 87504, 87505, 87517, 97590, 97591, 97592, 97609, 97616, 97617, 97625, 97636, 97642, 97643, 97663, 97665, 97667, 97668, 97669, 97673, 97682, 97716, 97730, 97731, 97734, 97766, 97767, 97768, 97821, 97832, 97833, 97857, 97863, 97873, 97874, 97875, 97880, 97881, 97886, 97888, 97903, 97907, 97908, 97917, 97918, 97922, 97932, 97936, 97938, 97940, 97962, 97979, 97980, 97983, 97984, 97986, 97988, 97995, 97996, 98005, 98031, 98033, 98035, 98060, 98073, 98202, 98205, 98231, 98240, 98249, 98251, 98291, 98292, 98310, 98314, 98320, 98338, 98349, 98384, 98385, 98402, 98425, 98436, 98437, 98439, 98443, 98444, 98448, 98460, 98473, 98478, 98491, 98497, 98502, 98503, 98505, 98506, 98512, 98513, 98514, 98515, 98519, 98524, 98529, 98565, 98572, 98574, 98575, 98580, 98595, 98596, 98603, 98607, 98629, 98630, 98631, 98635, 98657, 98658, 98659, 98662, 98663, 98693, 98702, 98703, 98704, 98707, 98747, 98778, 98779, 98784, 98820, 98856, 98860, 98861, 98866, 98874, 98876, 98878, 98885, 98951, 99000, 99054, 99131, 99147, 99148, 99200, 99255, 99263, 99363, 99366, 99394, 99412, 99420, 99423, 99424, 99426, 99468, 99470, 99483, 99507, 99531, 99539, 99569, 99578, 99586, 99629, 99634, 99637, 99672, 99693, 99699, 99707, 99720, 99725, 99726, 99730, 99734, 99748, 99749, 99796, 99807, 99935, 99938, 99940, 100009, 100010, 100049, 100077, 100085, 100112, 100133, 100166, 100168, 100179, 100181, 100182, 100183, 100185, 100226, 100227, 100240, 100245, 100268, 100283, 100294, 100298, 100305, 100306, 100382, 100388, 100401, 100402, 100432, 100451, 100465, 100500, 100518, 100526, 100532, 100556, 100569, 100643, 100644, 100645, 100653, 100663, 100665, 100668, 100673, 100675, 100684, 100714, 100715, 100722, 100745, 100749, 100773, 100780, 100784, 100811, 100815, 100876, 100878, 100891, 100922, 100957, 100977, 100978, 100990, 101001, 101004, 101013, 101014, 101016, 101024, 101044, 101090, 101102, 101117, 101165, 101166, 101167, 101168, 101206, 101213, 101215, 101227, 101231, 101239, 101261, 101280, 101281, 101283, 101289, 101291, 101292, 101310, 101313, 101316, 101318, 101338, 101340, 101343, 101344, 101347, 101348, 101349, 101350, 101351, 101359, 101360, 101361, 101367, 101368, 101371, 101379, 101382, 101386, 101410, 101426, 101432, 101474, 101478, 101501, 101505, 101506, 101547, 101554, 101571, 101573, 101574, 101595, 101597, 101609, 101610, 101634, 101695, 101759, 101773, 101814, 101844, 101903, 101915, 101920, 101921, 101922, 101924, 101925, 101930, 101970, 101972, 101992, 102064, 102090, 102167, 102351, 102352, 102425, 102436, 102449, 102498, 102499, 102508, 102680, 102832, 102882, 102883, 102926, 102939, 102949, 102969, 102976, 102977, 102997, 103000, 103047, 103049, 103118, 103119, 103139, 103222, 103223, 103237, 103275, 103301, 103302, 103303, 103555, 103572, 103631, 103632, 103638, 103735, 103871, 103874, 103900, 104051, 104052, 104077, 104115, 104147, 104159, 104175, 104198, 104199, 104243, 104252, 104276, 104278, 104307, 104325, 104368, 104371, 104372, 104391, 104454, 104458, 104459, 104460, 104461, 104462, 104463, 104530, 104578, 104647, 104674, 104679, 104722, 104723, 104745, 104937, 104979, 104989, 105018, 105074, 105081, 105143, 105156, 105190, 105200, 105228, 105310, 105333, 105334, 105401, 105595, 105749, 105807, 105914, 105928, 105931, 105932, 105989, 106051, 106154, 106169, 106206, 106239, 106240, 106319, 106479, 106494, 106495, 106509, 106862, 106863, 106893, 106918, 106967, 107012, 107067, 107068, 107069, 107138, 107201, 107202, 107203, 107208, 107226, 107263, 107294, 107313, 107339, 107346, 107351, 107418, 107420, 107490, 107622, 107651, 107660, 107663, 107672, 107693, 107717, 107743, 107871, 107876, 107912, 107956, 107961, 108040, 108092, 108111, 108147, 108241, 108260, 108266, 108267, 108268, 108307, 108353, 108358, 108388, 108430, 108450, 108463, 108465, 108478, 108489, 108511, 108522, 108553, 108577, 108581, 108617, 108623, 108628, 108629, 108631, 108632, 108713, 108714, 108725, 108759, 108891, 108928, 108941, 108942, 108945, 108981, 108987, 108992, 109019, 109020, 109089, 109217, 109261, 109287, 109298, 109321, 109403, 109492, 109562, 109616, 109731, 109856, 109946, 109963, 109964, 110028, 110088, 110130, 110178, 110200, 110229, 110277, 110287, 110349, 110350, 110353, 110355, 110371, 110445, 110446, 110458, 110464, 110547, 110733, 110789, 110810, 110851, 111048, 111131, 111145, 111314, 111321, 111322, 111323, 111324, 111428, 111500, 111501, 111729, 111733, 111734, 111762, 111790, 111852, 111944, 111951, 112033, 112124, 112125, 112151, 112293, 112296, 112300, 112301, 112323, 112324, 112353, 112376, 112443, 112444, 112479, 112608, 112609, 112641, 112649, 112667, 112716, 112719, 112802, 112803, 112818, 113024, 113108, 113231, 113286, 113290, 113311, 113359, 113397, 113415, 113418, 113428, 113538, 113596, 113653, 113692, 113693, 113717, 113813, 113814, 113917, 113924, 113936, 113970, 113971, 114043, 114065, 114085, 114087, 114099, 114108, 114121, 114124, 114194, 114232, 114236, 114301, 114302, 114307, 114308, 114340, 114411, 114446, 114473, 114535, 114555, 114622, 114745, 114811, 114840, 114862, 114888, 114979, 114981, 115113, 115183, 115230, 115740, 115800, 116005, 116006, 116147, 116173, 116226, 116242, 116267, 116287, 116338, 116566, 116588, 116589, 116605, 116673, 116674, 116741, 116742, 116752, 116867, 117002, 117074, 117085, 117193, 117196, 117343, 117448, 117496, 117533, 117556, 117612, 117696, 117755, 117757, 117989, 118103, 118375, 118390, 118419, 119113, 119321, 119661, 119675, 119683, 119941, 119947, 120046, 120120, 120150, 120193, 120209, 120220, 120257, 120343, 120377, 120608, 120646, 120697, 120859, 120892, 121176, 121467, 122052, 122137, 122148, 122348, 122434, 122441, 122508, 122575, 122585, 122671, 122807, 122808, 123330, 123494, 123752, 123769, 123779, 123802, 123899, 123901, 124032, 124080, 124115, 124131, 124132, 124153, 124194, 124195, 124223, 124395, 124410, 124612, 124641, 124675, 124756, 124786, 124845, 124858, 125038, 125124, 125206, 125367, 125428, 125446, 125682, 125839, 125868, 125869, 126016, 126047, 126192, 126213, 126288, 126357, 126529, 126546, 126659, 126790, 126791, 126793, 126830, 126897, 127050, 127227, 127230, 127366, 127368, 127371, 127399, 127400, 127401, 127412, 127549, 127550, 127688, 127720, 127911, 128034, 128207, 128223, 128399, 128545, 128546, 128547, 128643, 128705, 128712, 128715, 128740, 128757, 128828, 128893, 129068, 129188, 129190, 129191, 129192, 129193, 129195, 129196, 129201, 129277, 129386, 129664, 129759, 129814, 129874, 129898, 130003, 130166, 130298, 130319, 130549, 130586, 130588, 130591, 130592, 130696, 130706, 130997, 131005, 131019, 131083, 131149, 131150, 131182, 131264, 131516, 131518, 131520, 131548, 131565, 131584, 131646, 131680, 131681, 131773, 131863, 131878, 131912, 131930, 131942, 132010, 132052, 132071, 132096, 132126, 132171, 132351, 132405, 132420, 132456, 132467, 132473, 132474, 132525, 132526, 132528, 132532, 132806, 133007, 133124, 133175, 133412, 133844, 133845, 133891, 133898, 133965, 134120, 134131, 134252, 134732, 135102, 135136, 135384, 135643, 135778, 135806, 135865, 136064, 136080, 136150, 136192, 136226, 136263, 136344, 136428, 136430, 136435, 136436, 136707, 136804, 136829, 136880, 136934, 136947, 137227, 137281, 137312, 137337, 137612, 137633, 137726, 137735, 137804, 137819, 137822, 137908, 137909, 138056, 138060, 138424, 138452, 138459, 138565, 138700, 138714, 138788, 138882, 139092, 139093, 139095, 139274, 139303, 139310, 139311, 139369, 139435, 139449, 139498, 139518, 139586, 139587, 139606, 139630, 139643, 139648, 139754, 139804, 139820, 139821, 139825, 140291, 140350, 140439, 140457, 140499, 140501, 140502, 140596, 140642, 140643, 140660, 140700, 140753, 140754, 140830, 140960, 141014, 141182, 141208, 141212, 141249, 141350, 141351, 141352, 141391, 141534, 141774, 141785, 141821, 141852, 141879, 141911, 141949, 142074, 142193, 142329, 142343, 142455, 142598, 142599, 142666, 142701, 142838, 142849, 142853, 142877, 142914, 142984, 143064, 143080, 143085, 143103, 143200, 143270, 143271, 143277, 143327, 143337, 143338, 143417, 143598, 143653, 143846, 143866, 144092, 144144, 144176, 144323, 144533, 144553, 144677, 144932, 145064, 145139, 145140, 145260, 145545, 145560, 145604, 145608, 145665, 145728, 145739, 145740, 145815, 146065, 146066, 146206, 146210, 146233, 146234, 146323, 146346, 146475, 146493, 146503, 146625, 146637, 146638, 146646, 146650, 146676, 146722, 146836, 146850, 146867, 146921, 146922, 146953, 146954, 146962, 146984, 147103, 147105, 147369, 147463, 147571, 147642, 147850, 147864, 147885, 148048, 148098, 148109, 148116, 148465, 148862, 148969, 149028, 149073, 149118, 149326, 149874, 149883, 149939, 150075, 150077, 150078, 150672, 150695, 150957, 150972, 151040, 151117, 151189, 151252, 151300, 151379, 151380, 151384, 151513, 151514, 151606, 151639, 151679, 151799, 151801, 151806, 151807, 151847, 151970, 152072, 152137, 152523, 152677, 152681, 152682, 152802, 153152, 153288, 153332, 153339, 153360, 153406, 153452, 153518, 153554, 153629, 153676, 153687, 153800, 153818, 153841, 153845, 154064, 154116, 154214, 154364, 154384, 154391, 154412, 154454, 154459, 154473, 154587, 154643, 154673, 154692, 154745, 154765, 154768, 154963, 154965, 154967, 154982, 155011, 155070, 155089, 155158, 155168, 155202, 155211, 155227, 155389, 155418, 155419, 155502, 155527, 155645, 155657, 155730, 155783, 155838, 155890, 155907, 155908, 155963, 155982, 156001, 156023, 156039, 156040, 156067, 156092, 156110, 156111, 156131, 156184, 156395, 156415, 156631, 156632, 156822, 156841, 156854, 156891, 156896, 157198, 157295, 157371, 157397, 157765, 157960, 157965, 158028, 158036, 158166, 158417, 158530, 158559, 158704, 158709, 158791, 158895, 158898, 158926, 158927, 158931, 159039, 159042, 159074, 159309, 159322, 159483, 159559, 159807, 159808, 159831, 159926, 160090, 160181, 160188, 160275, 160389, 160442, 160447, 160488, 160515, 160589, 160803, 160900, 161364, 161410, 161476, 161645, 161802, 161923, 161964, 161992, 162002, 162144, 162291, 162669, 162670, 162694, 162780, 162785, 162803, 162804, 162890, 162893, 162896, 162983, 162985, 162987, 163076, 163077, 163078, 163079, 163132, 163133, 163134, 163135, 163137, 163139, 163142, 163144, 163146, 163147, 163151, 163205, 163263, 163270, 163292, 163327, 163329, 163542, 163571, 163623, 164117, 164172, 164212, 164244, 164299, 164312, 164702, 165056, 165070, 165171, 165253, 165254, 165314, 165445, 165523, 165530, 165598, 165790, 165855, 166104, 166216, 166240, 166372, 166442, 166452, 166457, 166477, 166521, 166522, 166527, 166531, 166610, 166611, 166613, 166617, 166699, 166710, 166715, 166794, 166828, 166873, 166896, 166910, 167087, 167141, 167142, 167143, 167144, 167146, 167151, 167152, 167336, 167419, 167486, 167927, 167984, 167991, 168013, 168138, 168139, 168194, 168345, 168374, 168500, 168537, 168623, 168872, 169258, 169295, 169315, 169362, 169402, 169417, 169420, 169440, 169441, 169559, 169579, 169580, 169581, 169582, 169583, 169584, 169692, 169755, 169927, 169931, 169935, 169969, 170019, 170068, 170083, 170110, 170113, 170130, 170221, 170468, 170503, 170577, 170604, 170695, 170732, 170890, 170891, 170892, 170893, 170916, 170935, 170938, 170942, 171018, 171025, 171026, 171031, 171038, 171040, 171046, 171099, 171110, 171115, 171400, 171457, 171545, 171627, 171630, 171637, 171642, 171748, 171952, 172019, 172190, 172192, 172355, 172416, 172420, 172439, 172453, 172463, 173172, 173263, 173295, 173523, 173533, 173584, 173692, 173693, 173694, 173780, 174043, 174044, 174070, 174576, 174596, 174653, 174654, 174802, 174914, 175019, 175198, 175199, 175409, 175422, 175443, 175450, 175868, 175872, 175914, 175977, 176053, 176063, 176158, 176234, 176246, 176273, 176276, 176287, 176292, 176298, 176301, 176311, 176314, 176370, 176496, 176508, 176509, 176642, 176660, 176702, 177104, 177120, 177159, 177175, 177191, 177271, 177385, 177474, 177476, 177501, 177506, 177552, 177580, 177634, 177637, 177679, 177689, 177704, 177709, 177761, 177814, 177937, 178005, 178022, 178025, 178031, 178046, 178083, 178090, 178100, 178312, 178433, 178434, 178462, 178467, 178495, 178533, 178548, 178550, 178675, 178680, 178701, 178707, 178754, 178781, 178788, 178789, 178868, 178869, 178886, 179054, 179062, 179297, 179302, 179344, 179678, 179689, 179694, 179696, 179813, 179828, 179852, 179874, 179878, 179879, 179885, 179919, 179930, 179950, 179955, 179965, 179966, 179979, 179981, 179992, 179998, 180052, 180082, 180136, 180292, 180332, 180367, 180425, 180436, 180516, 180523, 180675, 180745, 180746, 180794, 180812, 180825, 180894, 180929, 181078, 181182, 181244, 181443, 181444, 181447, 181641, 181839, 181841, 181951, 182060, 182158, 182205, 182206, 182255, 182300, 182309, 182317, 182469, 182483, 182544, 182578, 182587, 182616, 182771, 182814, 182896, 183127, 183133, 183161, 183270, 183274, 183275, 183291, 183385, 183423, 183660, 183965, 183984, 184034, 184072, 184237, 184279, 184321, 184322, 184356, 184492, 184575, 184591, 184639, 184694, 184951, 184989, 185116, 185211, 185213, 185262, 185407, 185514, 185515, 185519, 185542, 185543, 185544, 185575, 185657, 185660, 185736, 185753, 185756, 185773, 185801, 185857, 185874, 185875, 185880, 185939, 185993, 186052, 186161, 186190, 186333, 186497, 186524, 186541, 186561, 186621, 186712, 186742, 186743, 186744, 186794, 186863, 186914, 186920, 187260, 187261, 187264, 187267, 187316, 187331, 187387, 187402, 187464, 187538, 187663, 187869, 187892, 187901, 187921, 187924, 187940, 187941, 187942, 187989, 188035, 188139, 188388, 188487, 188892, 189046, 189117, 189123, 189137, 189275, 189326, 189565, 189796, 189987, 190054, 190143, 190244, 190327, 190569, 190704, 190840, 191205, 191656, 191718, 191788, 192261, 192507, 192800, 192808, 192809, 193968, 194028, 194219, 194317, 194393, 194447, 194742, 194829, 194884, 195153, 195200, 195201, 195209, 195240, 195268, 195322, 195333, 195448, 195494, 195496, 195515, 195516, 195518, 195539, 195571, 195600, 195604, 195734, 196012, 196029, 196144, 196187, 196218, 196219, 196222, 196356, 196840, 196935, 196974, 197474, 197715, 197731, 197754, 197824, 197868, 198113, 198188, 198373, 198374, 198376, 198409, 198692, 198709, 198727, 198939, 198946, 198966, 199007, 199029, 199066, 199111, 199112, 199152, 199185, 199217, 199221, 199340, 199342, 199404, 199408, 199547, 199588, 199748, 199793, 200294, 200455, 200578, 200637, 200769, 200927, 200929, 201388, 201514, 201817, 201903, 202102, 202250, 202269, 202381, 202955, 202985, 203473, 203490, 204011, 204066, 204293, 204356, 204362, 204363, 204389, 204429, 204431, 204466, 204604, 204650, 204738, 204747, 205081, 205432, 205896, 205909, 206401, 206521, 206814, 206914, 206949, 206951, 207141, 207191, 207327, 207329, 207385, 207674, 207809, 208044, 208754, 208766, 209219, 209247, 209499, 209502, 209504, 209669, 209670, 209762, 209827, 209872, 209895, 209939, 209961, 209963, 209980, 209983, 209984, 210031, 210032, 210234, 210483, 211304, 211308, 211495, 211711, 211778, 211877, 212503, 212618, 212799, 212888, 213360, 213477, 213656, 213657, 213702, 213752, 213805, 213846, 213860, 217013, 217070, 217136, 217331, 217434, 218099, 219714, 219904, 221347,
] as const;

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

function buildCatalog(): PlayableAnime[] {
  const map = new Map<number, StreamSource[]>();

  MUSE_IDS.forEach((id, i) => {
    const list = map.get(id) || [];
    if (MUSE_SOURCES[i]) list.push(MUSE_SOURCES[i]);
    map.set(id, list);
  });

  ANI_ONE_IDS.forEach((id, i) => {
    const list = map.get(id) || [];
    const src = ANI_ONE_SOURCES[i % ANI_ONE_SOURCES.length];
    if (src) list.push(src);
    map.set(id, list);
  });

  ITS_ANIME_IDS.forEach((id, i) => {
    const list = map.get(id) || [];
    const src = ITS_ANIME_SOURCES[i % ITS_ANIME_SOURCES.length];
    if (src) list.push(src);
    map.set(id, list);
  });

  ARCHIVE_IDS.forEach((id, i) => {
    const list = map.get(id) || [];
    const src = ARCHIVE_SOURCES[i % ARCHIVE_SOURCES.length];
    if (src) list.push(src);
    map.set(id, list);
  });

  return Array.from(map.entries()).map(([animeId, sources]) =>
    buildPlayableEntry(animeId, sources, 0)
  );
}

export const PLAYABLE_CATALOG: PlayableAnime[] = buildCatalog();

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