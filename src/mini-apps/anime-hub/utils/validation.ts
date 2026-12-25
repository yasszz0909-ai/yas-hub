import type { PlayableAnime, StreamSource } from "../types";

/** YouTube video IDs are exactly 11 characters of [A-Za-z0-9_-]. */
export const YOUTUBE_VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * YouTube playlist IDs start with a known prefix and use [A-Za-z0-9_-].
 * Accepted prefixes: PL (playlist), UU (uploads), LL (likes), OL (other), FL (favorites).
 */
export const YOUTUBE_PLAYLIST_ID_REGEX = /^(PL|UU|LL|OL|FL)[A-Za-z0-9_-]{10,}$/;

export function isValidYouTubeVideoId(value: unknown): value is string {
  return typeof value === "string" && YOUTUBE_VIDEO_ID_REGEX.test(value);
}

export function isValidYouTubePlaylistId(value: unknown): value is string {
  return typeof value === "string" && YOUTUBE_PLAYLIST_ID_REGEX.test(value);
}

/** Accepts only https URLs on youtube.com (channel URLs for official sources). */
export function isValidYouTubeChannelUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com";
  } catch {
    return false;
  }
}

export function isValidDailymotionVideoId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+$/.test(value);
}

export function hasPlayableSource(entry: PlayableAnime): boolean {
  return Boolean(entry.sources && entry.sources.length > 0);
}

/**
 * Validates a single catalog entry. Returns a list of human-readable problems (empty = valid).
 * Entries marked "verified" MUST have at least one valid streaming source.
 */
export function validatePlayableEntry(entry: PlayableAnime): string[] {
  const issues: string[] = [];

  if (!entry || typeof entry !== "object") return ["Entri katalog tidak valid."];
  if (!Number.isInteger(entry.animeId) || entry.animeId <= 0) {
    issues.push("animeId harus bilangan bulat positif.");
  }
  if (
    entry.provider !== "anilist" &&
    entry.provider !== "tenrai" &&
    entry.provider !== "kitsu" &&
    entry.provider !== "tmdb"
  ) {
    issues.push("provider harus anilist, tenrai, kitsu, atau tmdb.");
  }
  if (!Number.isInteger(entry.providerAnimeId) || entry.providerAnimeId <= 0) {
    issues.push("providerAnimeId harus bilangan bulat positif.");
  }
  if (!entry.sources || entry.sources.length === 0) {
    issues.push("Entri harus memiliki minimal satu sumber streaming.");
    return issues;
  }

  for (const [i, src] of entry.sources.entries()) {
    const prefix = `sources[${i}]`;
    if (src.provider === "youtube") {
      const yt = src as any;
      if (yt.playlistId !== undefined && !isValidYouTubePlaylistId(yt.playlistId)) {
        issues.push(`${prefix}.playlistId tidak valid: ${String(yt.playlistId)}`);
      }
      if (yt.videoId !== undefined && !isValidYouTubeVideoId(yt.videoId)) {
        issues.push(`${prefix}.videoId tidak valid: ${String(yt.videoId)}`);
      }
      if (yt.playlistId === undefined && yt.videoId === undefined) {
        issues.push(`${prefix} harus memiliki playlistId atau videoId.`);
      }
      if (typeof yt.channelName !== "string" || yt.channelName.trim() === "") {
        issues.push(`${prefix}.channelName wajib diisi.`);
      }
      if (!isValidYouTubeChannelUrl(yt.channelUrl)) {
        issues.push(`${prefix}.channelUrl harus URL https resmi youtube.com.`);
      }
    } else if (src.provider === "dailymotion") {
      const dm = src as any;
      if (!isValidDailymotionVideoId(dm.videoId)) {
        issues.push(`${prefix}.videoId tidak valid: ${String(dm.videoId)}`);
      }
    } else if (src.provider === "archive") {
      const arc = src as any;
      if (!arc.identifier || typeof arc.identifier !== "string") {
        issues.push(`${prefix}.identifier wajib diisi.`);
      }
      if (!arc.embedUrl || typeof arc.embedUrl !== "string") {
        issues.push(`${prefix}.embedUrl wajib diisi.`);
      }
    } else if (src.provider === "hls") {
      const hls = src as any;
      if (!hls.manifestUrl || typeof hls.manifestUrl !== "string") {
        issues.push(`${prefix}.manifestUrl wajib diisi.`);
      }
    }

    if (src.regionAvailability !== undefined) {
      if (
        !Array.isArray(src.regionAvailability) ||
        src.regionAvailability.some((code) => typeof code !== "string" || !/^[A-Z]{2}$/.test(code))
      ) {
        issues.push(`${prefix}.regionAvailability harus daftar kode negara ISO 3166-1 alpha-2 (mis. ID).`);
      }
    }
    if (src.verifiedAt !== undefined) {
      if (typeof src.verifiedAt !== "string" || Number.isNaN(Date.parse(src.verifiedAt))) {
        issues.push(`${prefix}.verifiedAt harus tanggal ISO yang valid.`);
      }
    }
    if (src.verificationStatus !== "verified" && src.verificationStatus !== "pending" && src.verificationStatus !== "unavailable") {
      issues.push(`${prefix}.verificationStatus tidak dikenal.`);
    }
    if (src.licenseVerification !== "verified" && src.licenseVerification !== "unverified" && src.licenseVerification !== "pending") {
      issues.push(`${prefix}.licenseVerification tidak dikenal.`);
    }
    if (src.embeddingStatus !== undefined && src.embeddingStatus !== "allowed" && src.embeddingStatus !== "unknown" && src.embeddingStatus !== "blocked" && src.embeddingStatus !== "restricted") {
      issues.push(`${prefix}.embeddingStatus tidak dikenal.`);
    }
    if (src.verificationStatus === "verified" && src.embeddingStatus !== "allowed") {
      issues.push(`${prefix}.embeddingStatus harus 'allowed' untuk sumber yang berstatus verified.`);
    }
  }

  if (entry.defaultSourceIndex !== undefined && (entry.defaultSourceIndex < 0 || entry.defaultSourceIndex >= entry.sources.length)) {
    issues.push("defaultSourceIndex di luar rentang sources.");
  }

  return issues;
}

export function validatePlayableCatalog(entries: readonly PlayableAnime[]): string[] {
  const issues: string[] = [];
  const seen = new Set<string>();

  entries.forEach((entry, index) => {
    for (const issue of validatePlayableEntry(entry)) {
      issues.push(`[${index}] ${issue}`);
    }
    if (!entry || typeof entry !== "object") return;
    const key = `${entry.provider}:${entry.providerAnimeId}`;
    if (seen.has(key)) {
      issues.push(`[${index}] Duplikat entri untuk ${key}.`);
    }
    seen.add(key);
    if (entry.animeId !== entry.providerAnimeId) {
      // Allowed only when animeId is explicitly documented; warn as issue to prevent mismatches.
      issues.push(`[${index}] animeId (${entry.animeId}) berbeda dari providerAnimeId (${entry.providerAnimeId}).`);
    }
  });

  return issues;
}

export function normalizeAnimeKey(provider: string, id: number): string {
  return `${provider}:${id}`;
}