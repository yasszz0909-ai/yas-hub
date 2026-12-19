/**
 * Safe localStorage cache with TTL for anime metadata.
 * - Never touches localStorage during SSR.
 * - Handles unavailable storage and corrupted JSON.
 * - Stores only non-sensitive public metadata.
 */

export const CACHE_PREFIX = "animehub:meta:v1:";
export const CACHE_TTL_CONFIG_KEY = "animehub:cache-ttl-hours";

export const MIN_CACHE_TTL_HOURS = 6;
export const MAX_CACHE_TTL_HOURS = 12;
export const DEFAULT_CACHE_TTL_HOURS = 8;

export const HOUR_MS = 60 * 60 * 1000;
export const DEFAULT_CACHE_TTL_MS = DEFAULT_CACHE_TTL_HOURS * HOUR_MS;

export interface CacheStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  get length(): number;
}

interface CacheEnvelope<T> {
  expiresAt: number;
  savedAt: number;
  data: T;
}

export function clampCacheTtlHours(hours: number): number {
  if (!Number.isFinite(hours)) return DEFAULT_CACHE_TTL_HOURS;
  return Math.min(MAX_CACHE_TTL_HOURS, Math.max(MIN_CACHE_TTL_HOURS, hours));
}

export function getDefaultStorage(): CacheStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Reads configured TTL in hours (6-12, default 8). Safe on server and broken storage. */
export function getCacheTtlHours(storage: CacheStorage | null = getDefaultStorage()): number {
  if (!storage) return DEFAULT_CACHE_TTL_HOURS;
  try {
    const raw = storage.getItem(CACHE_TTL_CONFIG_KEY);
    if (!raw) return DEFAULT_CACHE_TTL_HOURS;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_CACHE_TTL_HOURS;
    return clampCacheTtlHours(parsed);
  } catch {
    return DEFAULT_CACHE_TTL_HOURS;
  }
}

export function getCacheTtlMs(storage: CacheStorage | null = getDefaultStorage()): number {
  return getCacheTtlHours(storage) * HOUR_MS;
}

export function setCacheTtlHours(
  hours: number,
  storage: CacheStorage | null = getDefaultStorage()
): number {
  const clamped = clampCacheTtlHours(hours);
  if (!storage) return clamped;
  try {
    storage.setItem(CACHE_TTL_CONFIG_KEY, String(clamped));
  } catch {
    // Ignore storage write errors (quota, private mode, disabled storage).
  }
  return clamped;
}

export function buildCacheKey(key: string): string {
  return `${CACHE_PREFIX}${key}`;
}

export function readCache<T>(
  key: string,
  options?: { now?: number; storage?: CacheStorage | null }
): T | null {
  const storage = options?.storage === undefined ? getDefaultStorage() : options.storage;
  const now = options?.now ?? Date.now();
  if (!storage) return null;

  let raw: string | null;
  try {
    raw = storage.getItem(buildCacheKey(key));
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as CacheEnvelope<T> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.expiresAt !== "number" || typeof parsed.savedAt !== "number") {
      return null;
    }
    if (parsed.expiresAt <= now) {
      try {
        storage.removeItem(buildCacheKey(key));
      } catch {
        // Ignore cleanup failure.
      }
      return null;
    }
    return parsed.data as T;
  } catch {
    // Corrupted JSON: remove the broken entry.
    try {
      storage.removeItem(buildCacheKey(key));
    } catch {
      // Ignore cleanup failure.
    }
    return null;
  }
}

export function writeCache<T>(
  key: string,
  data: T,
  options?: { ttlMs?: number; now?: number; storage?: CacheStorage | null }
): boolean {
  const storage = options?.storage === undefined ? getDefaultStorage() : options.storage;
  const now = options?.now ?? Date.now();
  if (!storage) return false;

  const ttlMs =
    typeof options?.ttlMs === "number" && Number.isFinite(options.ttlMs) && options.ttlMs > 0
      ? options.ttlMs
      : getCacheTtlMs(storage);

  const envelope: CacheEnvelope<T> = {
    expiresAt: now + ttlMs,
    savedAt: now,
    data,
  };

  try {
    storage.setItem(buildCacheKey(key), JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function clearAnimeCache(storage: CacheStorage | null = getDefaultStorage()): number {
  if (!storage) return 0;
  let removed = 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
    }
    for (const k of keys) {
      storage.removeItem(k);
      removed += 1;
    }
  } catch {
    return 0;
  }
  return removed;
}
