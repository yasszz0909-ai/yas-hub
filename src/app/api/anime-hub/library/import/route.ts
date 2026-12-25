import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import {
  isMetadataProvider,
  isWatchStatus,
  type MetadataProvider,
  type WatchStatus,
} from "@/mini-apps/anime-hub/types";

export const dynamic = "force-dynamic";

const MAX_IMPORT_BYTES = 1024 * 1024; // 1 MB
const MAX_ROWS = 3000;

interface ImportRow {
  anime_id?: unknown;
  provider?: unknown;
  source_provider?: unknown;
  title?: unknown;
  cover_image?: unknown;
  created_at?: unknown;
  watched_at?: unknown;
  episode_label?: unknown;
  position_seconds?: unknown;
  status?: unknown;
  episodes_watched?: unknown;
}

interface ImportPayload {
  watchlist?: unknown;
  favorites?: unknown;
  history?: unknown;
}

function text(value: unknown, max: number): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

function isoDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeRows(value: unknown): ImportRow[] {
  return Array.isArray(value) ? (value.filter((row) => row && typeof row === "object") as ImportRow[]) : [];
}

/** Ubah satu baris impor menjadi baris database; null bila tidak valid. */
function toBaseRow(row: ImportRow, userId: string) {
  const animeId = Number(row.anime_id);
  if (!Number.isInteger(animeId) || animeId <= 0) return null;
  if (!isMetadataProvider(row.provider)) return null;
  const provider: MetadataProvider = row.provider;
  const sourceProvider = isMetadataProvider(row.source_provider)
    ? row.source_provider
    : provider;
  return {
    user_id: userId,
    anime_id: animeId,
    provider,
    source_provider: sourceProvider,
    title: text(row.title, 300) ?? "Anime",
    cover_image: text(row.cover_image, 1000),
  };
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Database belum terkonfigurasi." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Harap masuk untuk mengimpor data." }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<ImportPayload>(request, MAX_IMPORT_BYTES);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

    const watchlist = normalizeRows(body.watchlist);
    const favorites = normalizeRows(body.favorites);
    const history = normalizeRows(body.history);

    const total = watchlist.length + favorites.length + history.length;
    if (total === 0) {
      return NextResponse.json({ error: "Berkas impor tidak berisi data." }, { status: 400 });
    }
    if (total > MAX_ROWS) {
      return NextResponse.json(
        { error: `Terlalu banyak baris (maksimal ${MAX_ROWS}).` },
        { status: 413 }
      );
    }

    const now = new Date().toISOString();

    const watchlistRows = watchlist
      .map((row) => {
        const base = toBaseRow(row, user.id);
        if (!base) return null;
        const status: WatchStatus = isWatchStatus(row.status) ? row.status : "planned";
        const episodesWatched = Math.min(
          5000,
          Math.max(0, Math.trunc(Number(row.episodes_watched ?? 0)) || 0)
        );
        return {
          ...base,
          created_at: isoDate(row.created_at) ?? now,
          status,
          episodes_watched: episodesWatched,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    const favoriteRows = favorites
      .map((row) => {
        const base = toBaseRow(row, user.id);
        if (!base) return null;
        return { ...base, created_at: isoDate(row.created_at) ?? now };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    const historyRows = history
      .map((row) => {
        const base = toBaseRow(row, user.id);
        if (!base) return null;
        return {
          ...base,
          episode_label: text(row.episode_label, 120) ?? "Video",
          position_seconds: Math.max(0, Math.trunc(Number(row.position_seconds ?? 0)) || 0),
          watched_at: isoDate(row.watched_at) ?? now,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    const imported = { watchlist: 0, favorites: 0, history: 0 };

    const batches: Array<{ table: string; rows: Record<string, unknown>[] }> = [
      { table: "anime_hub_watchlist", rows: watchlistRows },
      { table: "anime_hub_favorites", rows: favoriteRows },
      { table: "anime_hub_history", rows: historyRows },
    ];

    for (const { table, rows } of batches) {
      for (let index = 0; index < rows.length; index += 200) {
        const chunk = rows.slice(index, index + 200);
        const { error } = await supabase
          .from(table)
          .upsert(chunk, { onConflict: "user_id,provider,anime_id" });
        if (error) {
          console.error(`AnimeHub import failed for ${table}:`, error);
          const migration = (error as { code?: string }).code === "42703";
          return NextResponse.json(
            {
              error: migration
                ? "Kolom baru belum ada. Jalankan migrasi 017 di Supabase."
                : "Gagal mengimpor data akun.",
            },
            { status: 500 }
          );
        }
      }
      if (table === "anime_hub_watchlist") imported.watchlist = rows.length;
      else if (table === "anime_hub_favorites") imported.favorites = rows.length;
      else imported.history = rows.length;
    }

    return NextResponse.json({ ok: true, imported });
  } catch (error) {
    console.error("AnimeHub import error:", error);
    return NextResponse.json({ error: "Gagal mengimpor data akun." }, { status: 500 });
  }
}
