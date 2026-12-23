/**
 * Proxy media same-origin untuk file MP4 Otakudesu dan Nimegami.
 *
 * Server media menolak request browser yang membawa Referer/Origin situs lain
 * (403). Route ini mengambil file dari upstream tanpa Referer dan meneruskan
 * header Range agar seek/streaming tetap berjalan.
 */

import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const ALLOWED_HOST_SUFFIXES = [
  ".otakudesu.digital",
  "otakudesu.digital",
  ".moldocloud.com",
  "moldocloud.com",
  "stream-stor.berkasdrive.com",
  "hianime-play.halahgan.com",
];

function isAllowedMediaUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    if (!ALLOWED_HOST_SUFFIXES.some((suffix) => url.hostname === suffix || url.hostname.endsWith(suffix))) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

async function handle(request: NextRequest, method: "GET" | "HEAD") {
  const { searchParams } = new URL(request.url);
  const target = isAllowedMediaUrl(searchParams.get("url") ?? "");
  if (!target) {
    return NextResponse.json({ error: "URL media tidak diizinkan" }, { status: 400 });
  }

  const headers: Record<string, string> = {
    "User-Agent": USER_AGENT,
    Accept: "*/*",
  };
  const range = request.headers.get("range");
  if (range) headers.Range = range;
  const ifRange = request.headers.get("if-range");
  if (ifRange) headers["If-Range"] = ifRange;

  try {
    let currentUrl = target.toString();
    let upstream: Response | null = null;
    for (let redirectCount = 0; redirectCount < 5; redirectCount++) {
      upstream = await fetch(currentUrl, {
        method,
        headers,
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
      });

      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get("location");
        if (!location) break;
        const nextUrl = new URL(location, currentUrl);
        const allowed = isAllowedMediaUrl(nextUrl.toString());
        if (!allowed) {
          return NextResponse.json(
            { error: "Redirect media tidak diizinkan" },
            { status: 502 }
          );
        }
        currentUrl = allowed.toString();
        continue;
      }
      break;
    }

    if (!upstream) {
      return NextResponse.json({ error: "Gagal mengambil media" }, { status: 502 });
    }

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
