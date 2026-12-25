/**
 * Rate limiter abstraction for Yas-Hub API routes.
 *
 * Uses Upstash Redis REST API when UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN are configured (distributed across serverless
 * instances). Otherwise falls back to a bounded in-memory sliding-window
 * limiter suitable for single-instance/dev environments only.
 */

export interface RateLimitConfig {
  /** Logical bucket name (e.g., "admin-api", "favorites"). */
  bucket: string;
  /** Maximum requests allowed within windowMs. */
  limit: number;
  /** Window duration in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  backend: "upstash" | "memory";
}

interface MemoryEntry {
  timestamps: number[];
}

const MAX_MEMORY_KEYS = 5000;
const memoryStore = new Map<string, MemoryEntry>();

function pruneMemoryStore(now: number, maxAgeMs: number): void {
  if (memoryStore.size <= MAX_MEMORY_KEYS) return;
  for (const [key, entry] of memoryStore.entries()) {
    const active = entry.timestamps.filter((ts) => now - ts < maxAgeMs);
    if (active.length === 0) {
      memoryStore.delete(key);
    } else {
      entry.timestamps = active;
    }
    if (memoryStore.size <= MAX_MEMORY_KEYS * 0.8) break;
  }
}

function checkMemoryRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  pruneMemoryStore(now, config.windowMs);

  const entry = memoryStore.get(key) ?? { timestamps: [] };
  const windowStart = now - config.windowMs;
  const recent = entry.timestamps.filter((ts) => ts > windowStart);

  if (recent.length >= config.limit) {
    const oldestInWindow = recent[0] ?? now;
    entry.timestamps = recent;
    memoryStore.set(key, entry);
    return {
      allowed: false,
      limit: config.limit,
      remaining: 0,
      resetAt: oldestInWindow + config.windowMs,
      backend: "memory",
    };
  }

  recent.push(now);
  entry.timestamps = recent;
  memoryStore.set(key, entry);

  return {
    allowed: true,
    limit: config.limit,
    remaining: Math.max(0, config.limit - recent.length),
    resetAt: now + config.windowMs,
    backend: "memory",
  };
}

function isUpstashConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL &&
      process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

async function checkUpstashRateLimit(
  key: string,
  config: RateLimitConfig
): Promise<RateLimitResult | null> {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!baseUrl || !token) return null;

  const windowSec = Math.max(1, Math.ceil(config.windowMs / 1000));
  const redisKey = `yashub:rl:${config.bucket}:${key}`;

  try {
    const response = await fetch(`${baseUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, windowSec, "NX"],
        ["PTTL", redisKey],
      ]),
      cache: "no-store",
    });

    if (!response.ok) return null;
    const payload = (await response.json()) as Array<{ result?: number }>;
    const count = Number(payload?.[0]?.result ?? 0);
    const pttl = Number(payload?.[2]?.result ?? config.windowMs);
    const resetAt = Date.now() + (pttl > 0 ? pttl : config.windowMs);

    return {
      allowed: count <= config.limit,
      limit: config.limit,
      remaining: Math.max(0, config.limit - count),
      resetAt,
      backend: "upstash",
    };
  } catch {
    return null;
  }
}

/**
 * Gagal cepat bila produksi mewajibkan Upstash tetapi kuncinya kosong.
 * Aktifkan dengan RATE_LIMIT_REQUIRE_UPSTASH=1 supaya hitungan batas laju
 * berlaku sama di semua instans serverless.
 */
export function assertRateLimitBackend(): void {
  if (process.env.RATE_LIMIT_REQUIRE_UPSTASH !== "1") return;
  if (isUpstashConfigured()) return;
  throw new Error(
    "RATE_LIMIT_REQUIRE_UPSTASH=1 membutuhkan UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN."
  );
}

export async function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  assertRateLimitBackend();
  const safeId = identifier.slice(0, 128) || "anonymous";
  const key = `${config.bucket}:${safeId}`;

  if (isUpstashConfigured()) {
    const distributed = await checkUpstashRateLimit(safeId, config);
    if (distributed) return distributed;
  }

  return checkMemoryRateLimit(key, config);
}

export function buildRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const retryAfterSec = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
    ...(result.allowed ? {} : { "Retry-After": String(retryAfterSec) }),
  };
}

export function getRateLimitBackendName(): "upstash" | "memory" {
  return isUpstashConfigured() ? "upstash" : "memory";
}

export const ADMIN_RATE_LIMIT: RateLimitConfig = {
  bucket: "admin-api",
  limit: 60,
  windowMs: 60_000,
};

export const USER_MUTATION_RATE_LIMIT: RateLimitConfig = {
  bucket: "user-mutation",
  limit: 40,
  windowMs: 60_000,
};

export const ANALYTICS_RATE_LIMIT: RateLimitConfig = {
  bucket: "analytics-event",
  limit: 120,
  windowMs: 60_000,
};

export const ANIME_STREAM_RATE_LIMIT: RateLimitConfig = {
  bucket: "anime-stream",
  limit: 30,
  windowMs: 60_000,
};
