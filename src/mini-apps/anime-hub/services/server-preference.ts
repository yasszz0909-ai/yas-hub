"use client";

/**
 * Menyimpan server terakhir yang berhasil diputar untuk setiap judul.
 * Data disimpan di localStorage agar server yang sama dipilih lagi saat judul dibuka kembali.
 */

export interface PreferredServer {
  index: number;
  provider?: string;
  quality?: string;
  resolution?: number;
}

interface SourceLike {
  provider?: string;
  type?: string;
  quality?: string;
  resolution?: number;
}

const STORAGE_PREFIX = "anime-hub:preferred-server:v1:";

function storageKey(animeKey: string): string {
  return `${STORAGE_PREFIX}${animeKey}`;
}

export function loadPreferredServer(animeKey: string): PreferredServer | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(animeKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PreferredServer>;
    if (typeof parsed.index !== "number" || !Number.isFinite(parsed.index) || parsed.index < 0) {
      return null;
    }
    return {
      index: Math.trunc(parsed.index),
      provider: typeof parsed.provider === "string" ? parsed.provider : undefined,
      quality: typeof parsed.quality === "string" ? parsed.quality : undefined,
      resolution: typeof parsed.resolution === "number" && Number.isFinite(parsed.resolution) ? parsed.resolution : undefined,
    };
  } catch {
    return null;
  }
}

export function savePreferredServer(animeKey: string, server: PreferredServer): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      storageKey(animeKey),
      JSON.stringify({
        index: server.index,
        provider: server.provider,
        quality: server.quality,
        resolution: server.resolution,
        updatedAt: Date.now(),
      })
    );
  } catch {
    // localStorage dapat ditolak browser; abaikan.
  }
}

export function sourceSignature(source: SourceLike): string {
  return `${source.provider ?? source.type ?? ""}:${source.quality ?? ""}`;
}

export function pickPreferredSourceIndex(animeKey: string, sources: SourceLike[]): number {
  if (sources.length === 0) return 0;
  const preferred = loadPreferredServer(animeKey);
  if (!preferred) return 0;
  if (preferred.provider) {
    // Coba kecocokan penuh (provider + quality + resolution) terlebih dahulu.
    const wantedFull = `${preferred.provider}:${preferred.quality ?? ""}:${preferred.resolution ?? ""}`;
    const fullIndex = sources.findIndex(
      (src) => `${src.provider ?? src.type ?? ""}:${src.quality ?? ""}:${src.resolution ?? ""}` === wantedFull
    );
    if (fullIndex >= 0) return fullIndex;
    // Fallback ke provider + quality.
    if (preferred.quality !== undefined) {
      const wanted = `${preferred.provider}:${preferred.quality}`;
      const matchIndex = sources.findIndex((src) => sourceSignature(src) === wanted);
      if (matchIndex >= 0) return matchIndex;
    }
    // Fallback terakhir: provider saja, pilih resolusi terdekat.
    const providerIndices = sources
      .map((src, idx) => ({ src, idx }))
      .filter(({ src }) => (src.provider ?? src.type) === preferred.provider);
    if (providerIndices.length > 0) {
      if (preferred.resolution !== undefined) {
        providerIndices.sort((a, b) => {
          const ra = a.src.resolution ?? 0;
          const rb = b.src.resolution ?? 0;
          return Math.abs(ra - preferred.resolution!) - Math.abs(rb - preferred.resolution!);
        });
      }
      return providerIndices[0].idx;
    }
  }
  return preferred.index < sources.length ? preferred.index : 0;
}
