import { NextRequest, NextResponse } from "next/server";
import {
  getStreamingStatusForAnime,
  getPlayableEntry,
  STREAMING_STATUS_LABELS,
} from "@/mini-apps/anime-hub/catalog/playable-catalog";
import type { MetadataProvider } from "@/mini-apps/anime-hub/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const provider = (searchParams.get("provider") ?? "anilist") as MetadataProvider;
    const idRaw = searchParams.get("id");
    const id = idRaw ? Math.trunc(Number(idRaw)) : undefined;

    if (!id || id <= 0) {
      return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
    }

    const status = getStreamingStatusForAnime({ provider, id });
    const entry = getPlayableEntry(provider, id);
    const playable = Boolean(entry && entry.verificationStatus === "verified");

    return NextResponse.json({
      animeId: id,
      provider,
      streamingStatus: status,
      streamingLabel: STREAMING_STATUS_LABELS[status],
      playable,
      source: playable
        ? {
            playlistId: entry?.playlistId,
            videoId: entry?.videoId,
            channelName: entry?.channelName,
            channelUrl: entry?.channelUrl,
            language: entry?.language,
            region: entry?.region,
            embeddingStatus: entry?.embeddingStatus,
            licenseVerification: entry?.licenseVerification,
            verifiedAt: entry?.verifiedAt,
          }
        : null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat informasi streaming" },
      { status: 500 }
    );
  }
}