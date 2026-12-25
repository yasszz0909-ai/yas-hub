import { NextRequest, NextResponse } from "next/server";
import { readSafeJsonBody } from "@/lib/api-utils";
import {
  fetchAniListCatalog,
  fetchAniListList,
} from "@/mini-apps/anime-hub/providers/metadata/anilist";
import { fetchTenraiList } from "@/mini-apps/anime-hub/providers/metadata/tenrai";
import { isAnimePlayable } from "@/mini-apps/anime-hub/services/metadata-service";
import type { Anime } from "@/mini-apps/anime-hub/types";

export const dynamic = "force-dynamic";

interface RecommendationBody {
  historyIds?: number[];
  genres?: string[];
  excludeIds?: number[];
  limit?: number;
}

function cleanIds(value: unknown, max: number): number[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value.filter(
        (id): id is number => typeof id === "number" && Number.isInteger(id) && id > 0
      )
    )
  ).slice(0, max);
}

export async function POST(request: NextRequest) {
  try {
    const parsedBody = await readSafeJsonBody<RecommendationBody>(request);
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.data;
    const historyIds = cleanIds(body.historyIds, 20);
    const seedGenres = Array.isArray(body.genres)
      ? body.genres
          .filter((g): g is string => typeof g === "string" && g.trim() !== "")
          .map((g) => g.trim())
          .slice(0, 6)
      : [];
    const excludeIds = new Set<number>([...historyIds, ...cleanIds(body.excludeIds, 60)]);
    const limit = Math.min(20, Math.max(1, Math.trunc(Number(body.limit ?? 8)) || 8));

    // Ambil genre dari judul yang pernah ditonton.
    let historyItems: Anime[] = [];
    if (historyIds.length > 0) {
      try {
        historyItems = (await fetchAniListCatalog(historyIds)).items;
      } catch {
        historyItems = [];
      }
    }

    // Bobot: genre judul yang sedang dibuka lebih kuat, lalu genre dari riwayat tontonan.
    const weights = new Map<string, number>();
    for (const genre of seedGenres) {
      weights.set(genre, (weights.get(genre) ?? 0) + 2);
    }
    for (const item of historyItems) {
      for (const genre of item.genres) {
        weights.set(genre, (weights.get(genre) ?? 0) + 1);
      }
    }

    const topGenres = Array.from(weights.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 3)
      .map(([genre]) => genre);

    if (topGenres.length === 0) {
      return NextResponse.json({ items: [], genres: [] });
    }

    const candidates = new Map<string, { item: Anime; score: number }>();

    const addCandidates = (items: Anime[]) => {
      for (const item of items) {
        if (item.status === "upcoming") continue;
        if (item.provider === "anilist" && excludeIds.has(item.id)) continue;
        if (item.provider === "anilist" && historyIds.includes(item.id)) continue;
        const matchCount = topGenres.filter((g) => item.genres.includes(g)).length;
        const score = matchCount * 1000 + (item.popularity ?? 0) / 100;
        const key = `${item.provider}:${item.id}`;
        const existing = candidates.get(key);
        if (!existing || score > existing.score) {
          candidates.set(key, { item, score });
        }
      }
    };

    for (const genre of topGenres) {
      try {
        const result = await fetchAniListList({
          genre,
          page: 1,
          perPage: 24,
          sort: "POPULARITY_DESC",
        });
        addCandidates(result.items);
        if (result.items.length === 0) {
          const tenrai = await fetchTenraiList({ genre, page: 1, limit: 24, orderBy: "members" });
          addCandidates(tenrai.items);
        }
      } catch {
        // Jika AniList gagal, coba Tenrai untuk genre yang sama.
        try {
          const tenrai = await fetchTenraiList({ genre, page: 1, limit: 24, orderBy: "members" });
          addCandidates(tenrai.items);
        } catch {
          // Satu genre gagal tidak menggagalkan genre lain.
        }
      }
    }

    const ranked = Array.from(candidates.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    const items = ranked.map(({ item }) => ({
      ...item,
      playable: item.status !== "upcoming" && isAnimePlayable(item.provider, item.id),
    }));

    return NextResponse.json({ items, genres: topGenres });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat rekomendasi" },
      { status: 500 }
    );
  }
}
