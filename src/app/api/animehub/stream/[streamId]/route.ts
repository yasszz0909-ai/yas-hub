import { NextRequest, NextResponse } from "next/server";

import {
  findPublicStream,
  refreshPlaybackStream,
  streamNeedsRefresh,
  type PlaybackStreamRow,
} from "@/lib/animehub/playback";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

interface RouteParams {
  params: Promise<{ streamId: string }>;
}

function mediaHeaders(
  stream: PlaybackStreamRow,
  range: string | null,
  upstream: Response
): Headers {
  const headers = new Headers();
  const upstreamType = upstream.headers.get("content-type") ?? "";
  headers.set(
    "Content-Type",
    upstreamType.startsWith("video/") ? upstreamType : "video/mp4"
  );
  headers.set("Cache-Control", "private, no-store");
  headers.set("Accept-Ranges", "bytes");
  headers.set("X-Content-Type-Options", "nosniff");

  const contentRange = upstream.headers.get("content-range");
  if (contentRange) headers.set("Content-Range", contentRange);
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);
  return headers;
}

async function fetchMedia(
  stream: PlaybackStreamRow,
  range: string | null
): Promise<Response> {
  if (!stream.media_url) throw new Error("URL media belum tersedia");

  const headers: Record<string, string> = {
    Accept: "video/mp4,video/webm,*/*;q=0.8",
    "Accept-Encoding": "identity",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    ...stream.headers,
  };
  if (range) headers.Range = range;

  return fetch(stream.media_url, {
    headers,
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(300_000),
  });
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Stream belum tersedia." }, { status: 503 });
  }

  try {
    const { streamId } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(streamId)) {
      return NextResponse.json({ error: "Stream tidak valid." }, { status: 400 });
    }

    const stream = await findPublicStream(streamId);
    if (!stream || stream.media_type !== "mp4") {
      return NextResponse.json({ error: "Stream tidak ditemukan." }, { status: 404 });
    }

    const range = request.headers.get("range");
    let current = stream;
    let refreshed = false;

    if (streamNeedsRefresh(current)) {
      const refresh = await refreshPlaybackStream(current);
      refreshed = true;
      if (refresh.ok === false) {
        return NextResponse.json(
          { error: "Stream sedang dipulihkan." },
          { status: refresh.transient ? 503 : 404 }
        );
      }
      current = refresh.stream;
    }

    let upstream: Response;
    try {
      upstream = await fetchMedia(current, range);
    } catch {
      if (!refreshed) {
        const refresh = await refreshPlaybackStream(current);
        if (refresh.ok === true) {
          current = refresh.stream;
          upstream = await fetchMedia(current, range);
        } else {
          return NextResponse.json(
            { error: "Stream sedang dipulihkan." },
            { status: refresh.transient ? 503 : 404 }
          );
        }
      } else {
        return NextResponse.json({ error: "Stream tidak dapat dijangkau." }, { status: 502 });
      }
    }

    if (upstream.status !== 200 && upstream.status !== 206) {
      if (!refreshed) {
        const refresh = await refreshPlaybackStream(current);
        if (refresh.ok === true) {
          current = refresh.stream;
          upstream = await fetchMedia(current, range);
        } else {
          return NextResponse.json(
            { error: "Stream sedang dipulihkan." },
            { status: refresh.transient ? 503 : 404 }
          );
        }
      }
    }

    if (upstream.status !== 200 && upstream.status !== 206) {
      return NextResponse.json({ error: "Stream tidak dapat dijangkau." }, { status: 502 });
    }

    const contentType = upstream.headers.get("content-type") ?? "";
    if (contentType.includes("text/html")) {
      return NextResponse.json({ error: "Stream tidak dapat dijangkau." }, { status: 502 });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: mediaHeaders(current, range, upstream),
    });
  } catch {
    return NextResponse.json(
      { error: "Stream belum dapat dimuat." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
