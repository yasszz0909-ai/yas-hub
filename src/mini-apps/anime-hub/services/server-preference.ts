"use client";

/**
 * Menyimpan server terakhir yang berhasil diputar untuk setiap judul.
 * Data disimpan di localStorage agar server yang sama dipilih lagi saat judul dibuka kembali.
 */

export interface PreferredServer {
  index: number;
  provider?: string;
  quality?: string;
}

interface SourceLike {
  provider?: string;
  type?: string;
  quality?: string;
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
  if (preferred.provider && preferred.quality !== undefined) {
    const wanted = `${preferred.provider}:${preferred.quality}`;
    const matchIndex = sources.findIndex((src) => sourceSignature(src) === wanted);
    if (matchIndex >= 0) return matchIndex;
  }
  return preferred.index < sources.length ? preferred.index : 0;
}
