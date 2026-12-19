import type { PlayableAnime } from "../types";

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

export function hasPlayableSource(entry: PlayableAnime): boolean {
  return isValidYouTubePlaylistId(entry.playlistId) || isValidYouTubeVideoId(entry.videoId);
}

/**
 * Validates a single catalog entry. Returns a list of human-readable problems (empty = valid).
 * Entries marked "verified" MUST have a valid official source ID and channel information.
 */
export function validatePlayableEntry(entry: PlayableAnime): string[] {
  const issues: string[] = [];

  if (!entry || typeof entry !== "object") return ["Entri katalog tidak valid."];
  if (!Number.isInteger(entry.animeId) || entry.animeId <= 0) {
    issues.push("animeId harus bilangan bulat positif.");
  }
  if (entry.provider !== "anilist" && entry.provider !== "jikan") {
    issues.push("provider harus anilist atau jikan.");
  }
  if (!Number.isInteger(entry.providerAnimeId) || entry.providerAnimeId <= 0) {
    issues.push("providerAnimeId harus bilangan bulat positif.");
  }
  if (typeof entry.channelName !== "string" || entry.channelName.trim() === "") {
    issues.push("channelName wajib diisi.");
  }
  if (!isValidYouTubeChannelUrl(entry.channelUrl)) {
    issues.push("channelUrl harus URL https resmi youtube.com.");
  }
  if (entry.playlistId !== undefined && !isValidYouTubePlaylistId(entry.playlistId)) {
    issues.push(`playlistId tidak valid: ${String(entry.playlistId)}`);
  }
  if (entry.videoId !== undefined && !isValidYouTubeVideoId(entry.videoId)) {
    issues.push(`videoId tidak valid: ${String(entry.videoId)}`);
  }
  if (entry.playlistId === undefined && entry.videoId === undefined) {
    issues.push("Entri harus memiliki playlistId atau videoId.");
  }
  if (entry.region !== undefined) {
    if (
      !Array.isArray(entry.region) ||
      entry.region.some((code) => typeof code !== "string" || !/^[A-Z]{2}$/.test(code))
    ) {
      issues.push("region harus daftar kode negara ISO 3166-1 alpha-2 (mis. ID).");
    }
  }
  if (entry.verifiedAt !== undefined) {
    if (typeof entry.verifiedAt !== "string" || Number.isNaN(Date.parse(entry.verifiedAt))) {
      issues.push("verifiedAt harus tanggal ISO yang valid.");
    }
  }
  if (entry.verificationStatus === "verified") {
    if (!hasPlayableSource(entry)) {
      issues.push("Entri verified wajib memiliki playlistId atau videoId resmi.");
    }
    if (!entry.verifiedAt) {
      issues.push("Entri verified wajib memiliki verifiedAt.");
    }
    if (!entry.language) {
      issues.push("Entri verified wajib mencantumkan language.");
    }
    if (entry.licenseVerification !== "verified") {
      issues.push("Entri verified wajib memiliki licenseVerification = verified.");
    }
    if (entry.embeddingStatus !== "allowed") {
      issues.push("Entri verified wajib memiliki embeddingStatus = allowed.");
    }
    if (entry.streamingProvider !== "youtube") {
      issues.push("streamingProvider harus youtube.");
    }
  }
  if (entry.verificationStatus !== "verified" && entry.verificationStatus !== "pending" && entry.verificationStatus !== "unavailable") {
    issues.push("verificationStatus tidak dikenal.");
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
