import { NextRequest, NextResponse } from "next/server";
import {
  buildRateLimitHeaders,
  checkRateLimit,
  type RateLimitConfig,
} from "./rate-limit";

export const DEFAULT_MAX_BODY_BYTES = 64 * 1024; // 64 KB

export function getClientIdentifier(request: NextRequest, userId?: string | null): string {
  if (userId) return `user:${userId}`;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return `ip:${first}`;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return `ip:${realIp}`;
  return "ip:unknown";
}

export async function enforceRateLimit(
  request: NextRequest,
  config: RateLimitConfig,
  userId?: string | null
): Promise<NextResponse | null> {
  const result = await checkRateLimit(getClientIdentifier(request, userId), config);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Silakan coba lagi sebentar." },
      { status: 429, headers: buildRateLimitHeaders(result) }
    );
  }
  return null;
}

export interface JsonParseResult<T = Record<string, unknown>> {
  ok: boolean;
  data?: T;
  response?: NextResponse;
}

export async function readSafeJsonBody<T = Record<string, unknown>>(
  request: NextRequest,
  maxBytes: number = DEFAULT_MAX_BODY_BYTES
): Promise<JsonParseResult<T>> {
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const parsedLength = Number(contentLength);
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: `Ukuran payload melebihi batas maksimal ${Math.floor(maxBytes / 1024)} KB` },
          { status: 413 }
        ),
      };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Gagal membaca body permintaan" }, { status: 400 }),
    };
  }

  if (new TextEncoder().encode(rawText).byteLength > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Ukuran payload melebihi batas maksimal ${Math.floor(maxBytes / 1024)} KB` },
        { status: 413 }
      ),
    };
  }

  if (!rawText.trim()) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Body JSON tidak boleh kosong" }, { status: 400 }),
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Body JSON harus berupa objek" }, { status: 400 }),
      };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 }),
    };
  }
}

export function isSupabaseSchemaMissingError(error: {
  code?: string;
  message?: string;
} | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST205" ||
    error.code === "PGRST202" ||
    error.code === "42P01" ||
    error.code === "42883" ||
    Boolean(error.message?.includes("schema cache")) ||
    Boolean(error.message?.includes("does not exist"))
  );
}

/**
 * Escapes CSV cells and neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: unknown): string {
  let str: string;
  if (value === null || value === undefined) {
    str = "";
  } else if (typeof value === "object") {
    str = JSON.stringify(value);
  } else {
    str = String(value);
  }

  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

const SENSITIVE_KEY_PATTERN =
  /^(password|token|access_token|refresh_token|secret|api_key|service_role|authorization|cookie)$/i;

export function redactSensitiveFields<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) {
    return input.map((item) => redactSensitiveFields(item)) as unknown as T;
  }
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactSensitiveFields(value);
      }
    }
    return out as T;
  }
  return input;
}
