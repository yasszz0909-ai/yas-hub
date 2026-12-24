/**
 * AnimeHub Stream Resolver API
 * Endpoint: GET /api/anime/stream?title=<judul>&episode=<no>&alt=<judul lain>
 *
 * Mengembalikan daftar sumber stream (.mp4 / iframe embed) beserta daftar
 * episode yang tersedia, siap diputar oleh AnimePlayer di frontend.
 */

import { NextRequest, NextResponse } from "next/server";
import { resolveAnimeStream } from "@/lib/anime-stream/resolver";
import { enforceRateLimit } from "@/lib/api-utils";
import { ANIME_STREAM_RATE_LIMIT } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const rateLimited = await enforceRateLimit(request, ANIME_STREAM_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  try {
    const { searchParams } = new URL(request.url);
    const title = searchParams.get("title");
    const episodeRaw = searchParams.get("episode");
    const malIdRaw = searchParams.get("malId");
    const animeIdRaw = searchParams.get("animeId");
    const episodesRaw = searchParams.get("episodes");
    const formatRaw = searchParams.get("format");

    if (!title || title.trim() === "") {
      return NextResponse.json(
        { error: "Parameter 'title' wajib diisi" },
        { status: 400 }
      );
    }

    const episode = episodeRaw ? parseInt(episodeRaw, 10) : 1;
    if (isNaN(episode) || episode < 1) {
      return NextResponse.json(
        { error: "Parameter 'episode' harus berupa angka positif" },
        { status: 400 }
      );
    }

    const malId = malIdRaw ? parseInt(malIdRaw, 10) : undefined;
    const animeId = animeIdRaw ? parseInt(animeIdRaw, 10) : undefined;
    const totalEpisodes = episodesRaw ? parseInt(episodesRaw, 10) : undefined;
    const format = formatRaw?.trim() || undefined;
    const alt = searchParams.getAll("alt").map((v) => v.trim()).filter(Boolean);
    const titlesRaw = searchParams.get("titles");
    const titles = [
      ...alt,
      ...(titlesRaw ? titlesRaw.split("|").map((v) => v.trim()) : []),
    ].filter(Boolean);

    const result = await resolveAnimeStream({
      title: title.trim(),
      episode,
      malId: Number.isFinite(malId) ? malId : undefined,
      animeId: Number.isFinite(animeId) ? animeId : undefined,
      totalEpisodes:
        totalEpisodes !== undefined && Number.isFinite(totalEpisodes) && totalEpisodes > 0
          ? totalEpisodes
          : undefined,
      format,
      titles: titles.length > 0 ? titles : undefined,
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, max-age=10800", // 3 jam
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: "Gagal resolve stream",
        sources: [],
        cached: false,
        checkedAt: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
    },
  });
}
