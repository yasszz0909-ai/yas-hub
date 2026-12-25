import { NextRequest, NextResponse } from "next/server";
import { readSafeJsonBody } from "@/lib/api-utils";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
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

const USER_CACHE_TTL_MS = 10 * 60 * 1000;
const USER_CACHE_MAX = 300;
const HISTORY_WINDOW_DAYS = 90;
const userCache = new Map<
  string,
  { items: Anime[]; genres: string[]; at: number }
>();

// Isi awal untuk pengguna baru tanpa riwayat: judul populer, disimpan 30 menit.
const POPULAR_CACHE_TTL_MS = 30 * 60 * 1000;
let popularCache: { items: Anime[]; at: number } | null = null;

async function buildPopularFallback(excludeIds: number[], limit: number): Promise<Anime[]> {
  if (popularCache && Date.now() - popularCache.at < POPULAR_CACHE_TTL_MS) {
    const exclude = new Set(excludeIds);
    return popularCache.items
      .filter((item) => !(item.provider === "anilist" && exclude.has(item.id)))
      .slice(0, limit);
  }
  try {
    const popular = await fetchAniListList({
      page: 1,
      perPage: 30,
      sort: "POPULARITY_DESC",
      status: "completed",
    });
    const items = popular.items
      .filter((item) => item.status !== "upcoming")
      .map((item) => ({
        ...item,
        playable: isAnimePlayable(item.provider, item.id),
      }));
    if (items.length > 0) {
      popularCache = { items, at: Date.now() };
    }
    const exclude = new Set(excludeIds);
    return items.filter((item) => !(item.provider === "anilist" && exclude.has(item.id))).slice(0, limit);
  } catch {
    return [];
  }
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

function cleanGenres(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((genre): genre is string => typeof genre === "string" && genre.trim() !== "")
    .map((genre) => genre.trim())
    .slice(0, 6);
}

/** Hitung rekomendasi dari ID riwayat dan genre benih. */
async function buildRecommendations(input: {
  historyIds: number[];
  genres: string[];
  excludeIds: number[];
  limit: number;
}): Promise<{ items: Anime[]; genres: string[] }> {
  const { historyIds, genres: seedGenres, limit } = input;
  const excludeIds = new Set<number>([...historyIds, ...input.excludeIds]);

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
    // Pengguna baru: belum ada riwayat atau genre benih. Isi dengan judul populer.
    const fallback = await buildPopularFallback(input.excludeIds, limit);
    return { items: fallback, genres: [] };
  }

  const candidates = new Map<string, { item: Anime; score: number }>();

  const addCandidates = (items: Anime[]) => {
    for (const item of items) {
      if (item.status === "upcoming") continue;
      if (item.provider === "anilist" && excludeIds.has(item.id)) continue;
      const matchCount = topGenres.filter((genre) => item.genres.includes(genre)).length;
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

  return { items, genres: topGenres };
}

export async function POST(request: NextRequest) {
  try {
    const parsedBody = await readSafeJsonBody<RecommendationBody>(request);
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.data;
    const historyIds = cleanIds(body.historyIds, 20);
    const seedGenres = cleanGenres(body.genres);
    const excludeIds = cleanIds(body.excludeIds, 60);
    const limit = Math.min(20, Math.max(1, Math.trunc(Number(body.limit ?? 8)) || 8));

    const { items, genres } = await buildRecommendations({
      historyIds,
      genres: seedGenres,
      excludeIds,
      limit,
    });

    return NextResponse.json({ items, genres });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat rekomendasi" },
      { status: 500 }
    );
  }
}

/**
 * Rekomendasi dari riwayat akun sendiri (90 hari terakhir).
 * Hasil disimpan 10 menit per pengguna agar katalog tidak dipanggil berulang.
 */
export async function GET(request: NextRequest) {
  try {
    const limit = Math.min(
      20,
      Math.max(1, Math.trunc(Number(request.nextUrl.searchParams.get("limit") ?? 8)) || 8)
    );

    // Tamu atau Supabase belum diatur: beri judul populer sebagai isi awal.
    if (!isSupabaseConfigured()) {
      const fallback = await buildPopularFallback([], limit);
      return NextResponse.json({ items: fallback, genres: [], fallback: true });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const fallback = await buildPopularFallback([], limit);
      return NextResponse.json({ items: fallback, genres: [], fallback: true });
    }

    const cached = userCache.get(user.id);
    if (cached && Date.now() - cached.at < USER_CACHE_TTL_MS) {
      return NextResponse.json({
        items: cached.items.slice(0, limit),
        genres: cached.genres,
        cached: true,
      });
    }

    const since = new Date(Date.now() - HISTORY_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from("anime_hub_history")
      .select("anime_id, provider")
      .eq("user_id", user.id)
      .eq("provider", "anilist")
      .gte("watched_at", since)
      .order("watched_at", { ascending: false })
      .limit(60);

    if (error) {
      console.error("AnimeHub recommendation history read failed:", error);
      return NextResponse.json({ items: [], genres: [] });
    }

    const historyIds = Array.from(
      new Set(
        (data ?? [])
          .map((row) => Number(row.anime_id))
          .filter((id) => Number.isInteger(id) && id > 0)
      )
    ).slice(0, 20);

    if (historyIds.length === 0) {
      const fallback = await buildPopularFallback([], limit);
      return NextResponse.json({ items: fallback, genres: [], fallback: true });
    }

    const result = await buildRecommendations({
      historyIds,
      genres: [],
      excludeIds: [],
      limit: 20,
    });

    if (userCache.size >= USER_CACHE_MAX) {
      const oldestKey = userCache.keys().next().value;
      if (oldestKey) userCache.delete(oldestKey);
    }
    userCache.set(user.id, { items: result.items, genres: result.genres, at: Date.now() });

    return NextResponse.json({
      items: result.items.slice(0, limit),
      genres: result.genres,
      cached: false,
    });
  } catch (error) {
    console.error("AnimeHub recommendations GET failed:", error);
    return NextResponse.json({ items: [], genres: [] });
  }
}
