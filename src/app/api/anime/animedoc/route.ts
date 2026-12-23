/**
 * Proxy same-origin untuk URL video AnimeDoc (CDN) agar browser tidak diblokir
 * hotlinking. Meneruskan header Range agar seek tetap berjalan.
 */

import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function isPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === "localhost" || lower === "127.0.0.1" || lower === "::1") return true;
  // Blok rentang IP privat sederhana.
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(lower)) return true;
  return false;
}

function isAllowedTarget(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    if (!url.hostname || isPrivateHost(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

async function handle(request: NextRequest, method: "GET" | "HEAD") {
  const { searchParams } = new URL(request.url);
  const target = isAllowedTarget(searchParams.get("url") ?? "");
  if (!target) {
    return NextResponse.json({ error: "URL media tidak diizinkan" }, { status: 400 });
  }

  const headers: Record<string, string> = {
    "User-Agent": USER_AGENT,
    Accept: "*/*",
  };
  const referer = searchParams.get("referer");
  if (referer && /^https?:\/\//i.test(referer)) {
    headers.Referer = referer;
    try {
      headers.Origin = new URL(referer).origin;
    } catch {
      // Abaikan Origin jika referer tidak valid.
    }
  }
  const range = request.headers.get("range");
  if (range) headers.Range = range;
  const ifRange = request.headers.get("if-range");
  if (ifRange) headers["If-Range"] = ifRange;

  try {
    const upstream = await fetch(target.toString(), {
      method,
      headers,
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Upstream menolak permintaan (HTTP ${upstream.status})` },
        { status: upstream.status === 404 ? 404 : 502 }
      );
    }

    const outHeaders = new Headers();
    for (const name of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "last-modified",
      "etag",
    ]) {
      const value = upstream.headers.get(name);
      if (value) outHeaders.set(name, value);
    }
    if (!outHeaders.has("content-type")) outHeaders.set("content-type", "video/mp4");
    outHeaders.set("cache-control", "public, max-age=3600");

    if (method === "HEAD") {
      return new Response(null, { status: upstream.status, headers: outHeaders });
    }

    const contentType = (upstream.headers.get("content-type") || "").toLowerCase();
    const isManifest = contentType.includes("mpegurl") || contentType.includes("m3u8");
    if (isManifest) {
      const text = await upstream.text();
      const refererParam = referer ? `&referer=${encodeURIComponent(referer)}` : "";
      const rewritten = text.split(/\r?\n/).map((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) {
          // Rewrite URI="..." attributes inside tags.
          return line.replace(/URI="([^"]+)"/g, (_m, uri) => {
            try {
              const absolute = new URL(uri, target.toString()).toString();
              const proxied = `/api/anime/animedoc?url=${encodeURIComponent(absolute)}${refererParam}`;
              return `URI="${proxied}"`;
            } catch {
              return _m;
            }
          });
        }
        try {
          const absolute = new URL(trimmed, target.toString()).toString();
          return `/api/anime/animedoc?url=${encodeURIComponent(absolute)}${refererParam}`;
        } catch {
          return line;
        }
      }).join("\n");
      outHeaders.set("content-type", "application/vnd.apple.mpegurl");
      return new Response(rewritten, { status: upstream.status, headers: outHeaders });
    }

    return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal mengambil media" },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handle(request, "GET");
}

export async function HEAD(request: NextRequest) {
  return handle(request, "HEAD");
}