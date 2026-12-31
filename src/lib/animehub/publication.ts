import type {
  PublicationDecision,
  PublicationEpisodeFacts,
  PublicationStatus,
  SourceStatus,
} from "./types";

export interface AnimePublicationInput {
  sourceStatus: SourceStatus;
  title?: string | null;
  posterUrl?: string | null;
  synopsis?: string | null;
  type?: string | null;
  totalEpisodes?: number | null;
  year?: number | null;
  airingAt?: number | null;
  episodes: PublicationEpisodeFacts[];
}

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function regularEpisodes(episodes: PublicationEpisodeFacts[]) {
  return episodes
    .filter((episode) => episode.kind === "regular")
    .sort((a, b) => a.number - b.number);
}

/**
 * The publication state is derived from stored facts. It is never entered by
 * hand and never trusts a source status alone.
 */
export function decidePublication(input: AnimePublicationInput): PublicationDecision {
  const { sourceStatus, episodes } = input;

  if (!hasText(input.title) || !hasText(input.posterUrl)) {
    return { status: "HIDDEN", reason: "judul atau poster belum valid" };
  }

  if (sourceStatus === "UPCOMING") {
    // "COMING_SOON" hanya boleh untuk judul yang benar-benar belum tayang:
    // ada jadwal tayang di masa depan, atau tahun rilisnya tahun ini/nanti.
    // Sumber sering salah menandai judul lama sebagai UPCOMING; kalau
    // dibiarkan, katalog menampilkan anime 2008 sebagai "segera tayang".
    const airingAt = input.airingAt ?? null;
    const year = input.year ?? null;
    const futureAiring = airingAt !== null && airingAt > Date.now();
    const currentYear = new Date().getFullYear();
    const recentYear = year !== null && year >= currentYear;
    if (futureAiring || recentYear) {
      return { status: "COMING_SOON", reason: "sumber menyatakan belum tayang" };
    }
  }

  if (!hasText(input.type)) {
    return { status: "HIDDEN", reason: "tipe belum lengkap" };
  }

  // Sinopsis tidak lagi memblokir publikasi (sama seperti aturan di
  // AnimeData/backend.ts). Judul tanpa sinopsis tetap tampil; sinopsis
  // dilengkapi belakangan oleh job enrichment, bukan dijadikan gerbang.
  if (episodes.length === 0) {
    return { status: "HIDDEN", reason: "belum ada episode" };
  }

  const regular = regularEpisodes(episodes);
  if (regular.length === 0) {
    return { status: "HIDDEN", reason: "belum ada episode reguler" };
  }

  const numbers = regular.map((episode) => episode.number);
  if (numbers.some((number) => !Number.isInteger(number) || number < 1)) {
    return { status: "HIDDEN", reason: "nomor episode reguler tidak valid" };
  }

  const latest = numbers[numbers.length - 1];
  const unique = new Set(numbers);
  if (unique.size !== numbers.length) {
    return { status: "HIDDEN", reason: "nomor episode reguler duplikat" };
  }

  for (let number = 1; number <= latest; number += 1) {
    if (!unique.has(number)) {
      return { status: "HIDDEN", reason: `episode ${number} belum tersedia di daftar` };
    }
  }

  if (sourceStatus === "COMPLETED") {
    const total = input.totalEpisodes;
    if (!Number.isInteger(total) || total < 1) {
      return { status: "HIDDEN", reason: "total episode selesai tidak valid" };
    }
    if (regular.length !== total || latest !== total) {
      return { status: "HIDDEN", reason: "daftar episode belum lengkap sesuai metadata" };
    }
  }

  if (
    sourceStatus === "ONGOING" &&
    input.totalEpisodes > 0 &&
    regular.length > input.totalEpisodes
  ) {
    return { status: "HIDDEN", reason: "jumlah episode melebihi total metadata" };
  }

  if (episodes.some((episode) => episode.verificationStatus !== "VERIFIED")) {
    return { status: "HIDDEN", reason: "masih ada episode yang belum lolos verifikasi" };
  }

  return { status: "PLAYABLE", reason: "semua episode lolos verifikasi" };
}

export function isPublicPublicationStatus(status: string): status is PublicationStatus {
  return status === "COMING_SOON" || status === "PLAYABLE";
}
