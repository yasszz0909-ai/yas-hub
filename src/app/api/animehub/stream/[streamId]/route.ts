import { NextRequest, NextResponse } from "next/server";

import { resolveFreshPlaybackMedia } from "@/lib/animehub/playback-source";
import { snapshotGetPlaybackStream } from "@/lib/animehub/snapshot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

interface RouteParams {
  params: Promise<{ streamId: string }>;
}

function isPlayableType(mediaType: string): boolean {
  return mediaType === "mp4" || mediaType === "hls";
}

function responseHeaders(upstream: Response, mediaType: string): Headers {
  const headers = new Headers();
  const upstreamType = upstream.headers.get("content-type") ?? "";
  headers.set(
    "Content-Type",
    upstreamType.startsWith("video/") ||
      upstreamType.includes("mpegurl") ||
      upstreamType.includes("mpegURL")
      ? upstreamType
      : mediaType === "hls"
        ? "application/vnd.apple.mpegurl"
        : "video/mp4"
  );
  headers.set("Cache-Control", "private, no-store");
  headers.set("Accept-Ranges", "bytes");
  headers.set("X-Content-Type-Options", "nosniff");

  for (const name of ["content-range", "content-length"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return headers;
}

function rewritePlaylist(text: string, baseUrl: string): string {
  const absolute = (value: string) => {
    try {
      return new URL(value, baseUrl).toString();
    } catch {
      return value;
    }
  };
  return text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => `URI="${absolute(uri)}"`);
      }
      return absolute(trimmed);
    })
    .join("\n");
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const debug = request.nextUrl.searchParams.get("debug") === "1";

  try {
    const { streamId } = await params;
    if (!/^[a-z0-9]+$/i.test(streamId)) {
      return NextResponse.json({ error: "Stream tidak valid." }, { status: 400 });
    }

    const stream = await snapshotGetPlaybackStream(streamId);

    if (!stream || !isPlayableType(stream.mediaType)) {
      return NextResponse.json(
        { error: "Stream tidak ditemukan atau sudah kedaluwarsa." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    let mediaUrl = stream.mediaUrl;
    let mediaType = stream.mediaType;
    let sourceHeaders = stream.headers;
    let resolutionError: string | null = null;

    // Blogger and several other hosts sign the video URL for the caller's IP.
    // Resolve the embed here so the signed URL matches this server's egress.
    if (stream.embedUrl) {
      try {
        const fresh = await resolveFreshPlaybackMedia(stream.embedUrl);
        mediaUrl = fresh.mediaUrl;
        mediaType = fresh.mediaType;
        sourceHeaders = fresh.headers;
      } catch (error) {
        resolutionError = error instanceof Error ? error.message : String(error);
        // URL simpanan bisa berupa video tanpa audio (mis. itag 1080p Blogger).
        // Lebih baik gagal agar pemutar mencoba server lain / embed daripada
        // memutar video bisu.
        return NextResponse.json(
          {
            error: "Stream perlu diselesaikan ulang. Coba muat ulang episode.",
            ...(debug ? { detail: resolutionError, embedUrl: stream.embedUrl } : {}),
          },
          { status: 502, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    if (debug && resolutionError) {
      return NextResponse.json(
        { error: "debug", resolutionError, embedUrl: stream.embedUrl, mediaUrl },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!isPlayableType(mediaType)) {
      return NextResponse.json(
        { error: "Format stream tidak didukung." },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const range = request.headers.get("range");
    const headers: Record<string, string> = {
      Accept: "video/mp4,video/webm,*/*;q=0.8",
      "Accept-Encoding": "identity",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      ...sourceHeaders,
    };
    if (range) headers.Range = range;

    const upstream = await fetch(mediaUrl, {
      headers,
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(300_000),
    });

    if (upstream.status !== 200 && upstream.status !== 206) {
      return NextResponse.json(
        {
          error: "Stream tidak dapat dijangkau. Coba muat ulang episode.",
          ...(debug
            ? {
                upstreamStatus: upstream.status,
                upstreamType: upstream.headers.get("content-type"),
                mediaHost: new URL(mediaUrl).hostname,
              }
            : {}),
        },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const contentType = upstream.headers.get("content-type") ?? "";
    if (contentType.includes("text/html")) {
      return NextResponse.json(
        { error: "Sumber stream mengembalikan halaman, bukan video." },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const looksLikePlaylist = mediaType === "hls" || /mpegurl/i.test(contentType);
    if (looksLikePlaylist) {
      const text = await upstream.text();
      const playlistHeaders = responseHeaders(upstream, mediaType);
      playlistHeaders.delete("content-length");
      playlistHeaders.delete("content-range");
      playlistHeaders.set("Content-Type", "application/vnd.apple.mpegurl");
      return new Response(rewritePlaylist(text, mediaUrl), {
        status: 200,
        headers: playlistHeaders,
      });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders(upstream, mediaType),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Stream belum dapat dimuat.",
        ...(debug
          ? { detail: error instanceof Error ? error.message : String(error) }
          : {}),
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
