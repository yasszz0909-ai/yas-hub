import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { isSupabaseSchemaMissingError, readSafeJsonBody } from "@/lib/api-utils";
import {
  fetchAniListAiringInfo,
  type AniListAiringInfo,
} from "@/mini-apps/anime-hub/providers/metadata/anilist";

export const dynamic = "force-dynamic";

interface WatchlistUpdateInput {
  animeId?: number;
  provider?: string;
  title?: string;
  coverImage?: string;
  knownLatest?: number;
}

interface WatchlistUpdateResult {
  animeId: number;
  provider: string;
  title: string;
  coverImage?: string;
  latestEpisode: number;
  nextEpisode?: number;
  nextEpisodeAt?: number;
  status?: string;
}

export async function POST(request: NextRequest) {
  try {
    const parsedBody = await readSafeJsonBody<{ items?: WatchlistUpdateInput[] }>(request);
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.data;
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems
      .filter(
        (item): item is WatchlistUpdateInput & { animeId: number } =>
          Boolean(item && typeof item.animeId === "number" && Number.isFinite(item.animeId) && item.animeId > 0)
      )
      .slice(0, 50);

    if (items.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const ids = Array.from(
      new Set(items.filter((item) => (item.provider ?? "anilist") === "anilist").map((item) => item.animeId))
    );

    if (ids.length === 0) {
      return NextResponse.json({ items: [] });
    }

    let airingInfo: AniListAiringInfo[] = [];
    try {
      airingInfo = await fetchAniListAiringInfo(ids);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Gagal memuat jadwal rilis anime" },
        { status: 502 }
      );
    }

    const infoMap = new Map(airingInfo.map((info) => [info.id, info]));
    const results: WatchlistUpdateResult[] = [];
    const notificationsToInsert: Array<{
      animeId: number;
      provider: string;
      title: string;
      episode: number;
    }> = [];

    for (const item of items) {
      // Jadwal tayang hanya tersedia untuk item ber-ID AniList.
      if ((item.provider ?? "anilist") !== "anilist") continue;
      const provider = "anilist";
      const meta = infoMap.get(item.animeId);
      if (!meta) continue;
      const title = meta.title || item.title || "Anime";
      results.push({
        animeId: item.animeId,
        provider,
        title,
        coverImage: meta.coverImage || item.coverImage,
        latestEpisode: meta.latestEpisode,
        nextEpisode: meta.nextEpisode,
        nextEpisodeAt: meta.nextEpisodeAt,
        status: meta.status,
      });

      if (
        typeof item.knownLatest === "number" &&
        Number.isFinite(item.knownLatest) &&
        item.knownLatest >= 0 &&
        meta.latestEpisode > item.knownLatest
      ) {
        notificationsToInsert.push({
          animeId: item.animeId,
          provider,
          title,
          episode: meta.latestEpisode,
        });
      }
    }

    // Simpan juga ke pusat notifikasi platform bila pengguna sedang masuk.
    if (notificationsToInsert.length > 0 && isSupabaseConfigured()) {
      try {
        const supabase = await createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const rows = notificationsToInsert.slice(0, 20).map((entry) => ({
            user_id: user.id,
            type: "mini_app",
            title: `Episode baru: ${entry.title}`.slice(0, 160),
            body: `Episode ${entry.episode} dari ${entry.title} sudah tersedia. Tonton sekarang.`.slice(0, 1000),
            action_url: "/apps/anime-hub",
            metadata: {
              animeId: entry.animeId,
              provider: entry.provider,
              episode: entry.episode,
            },
          }));
          const { error } = await supabase.from("notifications").insert(rows);
          if (error && !isSupabaseSchemaMissingError(error)) {
            console.error("Error inserting AnimeHub watchlist notification:", error);
          }
        }
      } catch {
        // Notifikasi platform opsional; jangan gagalkan respons jadwal rilis.
      }
    }

    return NextResponse.json({ items: results });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memeriksa pembaruan Watchlist" },
      { status: 500 }
    );
  }
}
