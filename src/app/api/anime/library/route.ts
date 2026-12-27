import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { isAdultOrExplicitContent } from "@/lib/anime/content-safety";

export const dynamic = "force-dynamic";

const VALID_STATUSES = ["watching", "completed", "dropped", "plan_to_watch"] as const;
type LibraryStatus = (typeof VALID_STATUSES)[number];

interface LibraryRow {
  mal_id: number;
  status: LibraryStatus;
  current_episode: number;
  score: number | null;
  is_favorite: boolean;
  last_watched_at: string | null;
  created_at: string;
  updated_at: string;
}

interface CatalogRow {
  mal_id: number;
  title_romaji: string;
  title_english: string | null;
  title_indonesian: string | null;
  title_normalized: string | null;
  synopsis: string | null;
  episodes: number | null;
  status: string | null;
  season: string | null;
  year: number | null;
  score: number | null;
  poster_url: string | null;
  poster_url_small: string | null;
  poster_url_large: string | null;
  genres: string[] | null;
  studios: string[] | null;
  source: string | null;
  rating: string | null;
}

function isValidStatus(value: unknown): value is LibraryStatus {
  return typeof value === "string" && (VALID_STATUSES as readonly string[]).includes(value);
}

function toLibraryEntry(row: LibraryRow, catalog?: CatalogRow) {
  const genres = catalog?.genres ?? [];
  const adult = isAdultOrExplicitContent({
    title: catalog?.title_romaji,
    genres,
    rating: catalog?.rating ?? undefined,
  });

  return {
    malId: row.mal_id,
    status: row.status,
    currentEpisode: row.current_episode ?? 0,
    score: row.score !== null && row.score !== undefined ? Number(row.score) : null,
    isFavorite: row.is_favorite === true,
    lastWatchedAt: row.last_watched_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    anime: catalog && !adult
      ? {
          malId: catalog.mal_id,
          titleRomaji: catalog.title_romaji,
          titleEnglish: catalog.title_english ?? undefined,
          titleIndonesian: catalog.title_indonesian ?? undefined,
          titleNormalized: catalog.title_normalized ?? "",
          synopsis: catalog.synopsis ?? undefined,
          episodes: catalog.episodes ?? undefined,
          status: catalog.status ?? undefined,
          season: catalog.season ?? undefined,
          year: catalog.year ?? undefined,
          score: catalog.score ?? undefined,
          posterUrl: catalog.poster_url ?? undefined,
          posterUrlSmall: catalog.poster_url_small ?? undefined,
          posterUrlLarge: catalog.poster_url_large ?? undefined,
          genres,
          studios: catalog.studios ?? [],
          source: catalog.source ?? "jikan",
        }
      : null,
  };
}

async function enrichRows(
  supabase: Awaited<ReturnType<typeof createClient>>,
  rows: LibraryRow[]
) {
  if (rows.length === 0) return [];
  const malIds = Array.from(new Set(rows.map((row) => row.mal_id)));
  const { data: catalogRows } = await supabase
    .from("anime_hub_catalog")
    .select(
      "mal_id, title_romaji, title_english, title_indonesian, title_normalized, synopsis, episodes, status, season, year, score, poster_url, poster_url_small, poster_url_large, genres, studios, source, rating"
    )
    .eq("is_published", true)
    .eq("playability_status", "verified")
    .eq("is_safe", true)
    .gt("playable_episode_count", 0)
    .in("mal_id", malIds);

  const catalogById = new Map<number, CatalogRow>();
  for (const catalog of catalogRows ?? []) {
    const row = catalog as CatalogRow;
    // Pengguna tidak boleh menerima metadata dewasa lewat jalur pustaka.
    if (
      isAdultOrExplicitContent({
        title: row.title_romaji,
        genres: row.genres ?? [],
        rating: row.rating ?? undefined,
      })
    ) {
      continue;
    }
    catalogById.set(row.mal_id, row);
  }

  return rows
    .map((row) => toLibraryEntry(row, catalogById.get(row.mal_id)))
    .filter((entry) => entry.anime !== null);
}

async function recordLibraryEvent(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  eventType: "library_add" | "library_update" | "library_remove",
  malIds: number[]
) {
  if (malIds.length === 0) return;
  try {
    await supabase.from("anime_event").insert(
      malIds.map((malId) => ({
        user_id: userId,
        event_type: eventType,
        mal_id: malId,
      }))
    );
  } catch {
    // Telemetri bersifat tambahan dan tidak boleh membatalkan simpan pustaka.
  }
}

async function getSession(request: NextRequest) {
  if (!isSupabaseConfigured()) return { error: "not_configured" as const };
  const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT);
  if (rateLimited) return { response: rateLimited };
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return {
      response: NextResponse.json(
        { data: [], authenticated: false, configured: true, schemaReady: true },
        { status: 401 }
      ),
    };
  }
  return { supabase, user };
}

/**
 * Ambil pustaka pengguna beserta metadata katalog. Data privat dilindungi RLS.
 */
export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if ("error" in session) {
    return NextResponse.json(
      { data: [], authenticated: false, configured: false, schemaReady: false },
      { status: 200 }
    );
  }
  if ("response" in session) return session.response;

  const { supabase, user } = session;
  const { data, error } = await supabase
    .from("anime_hub_watchlist")
    .select(
      "mal_id, status, current_episode, score, is_favorite, last_watched_at, created_at, updated_at"
    )
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return NextResponse.json({
        data: [],
        authenticated: true,
        configured: true,
        schemaReady: false,
        message: "Tabel pustaka AnimeHub belum tersedia.",
      });
    }
    return NextResponse.json({ error: "Gagal memuat pustaka" }, { status: 500 });
  }

  const entries = await enrichRows(supabase, (data ?? []) as LibraryRow[]);
  return NextResponse.json({
    data: entries,
    authenticated: true,
    configured: true,
    schemaReady: true,
  });
}

interface LibraryInput {
  malId?: unknown;
  status?: unknown;
  currentEpisode?: unknown;
  score?: unknown;
  isFavorite?: unknown;
}

function toPatch(input: LibraryInput): Record<string, unknown> | null {
  const patch: Record<string, unknown> = {};
  if (input.status !== undefined) {
    if (!isValidStatus(input.status)) return null;
    patch.status = input.status;
  }
  if (input.currentEpisode !== undefined) {
    const episode = Number(input.currentEpisode);
    if (!Number.isInteger(episode) || episode < 0 || episode > 100000) return null;
    patch.current_episode = episode;
    patch.last_watched_at = new Date().toISOString();
  }
  if (input.score !== undefined) {
    if (input.score === null || input.score === "") {
      patch.score = null;
    } else {
      const score = Number(input.score);
      if (!Number.isFinite(score) || score < 0 || score > 10) return null;
      patch.score = Math.round(score * 10) / 10;
    }
  }
  if (input.isFavorite !== undefined) {
    if (typeof input.isFavorite !== "boolean") return null;
    patch.is_favorite = input.isFavorite;
  }
  return patch;
}

/**
 * Simpan/ubah item pustaka. Mendukung satu item atau impor batch (maks. 80).
 * tidak menghapus progres yang sudah ada saat hanya status/favorit yang diubah.
 */
export async function POST(request: NextRequest) {
  const session = await getSession(request);
  if ("error" in session) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    );
  }
  if ("response" in session) return session.response;
  if (!("supabase" in session) || !("user" in session)) {
    return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
  }

  const { supabase, user } = session;
  const parsed = await readSafeJsonBody<{
    action?: unknown;
    malId?: unknown;
    items?: unknown;
  }>(request, 96 * 1024);
  if (!parsed.ok) return parsed.response;

  const action = typeof parsed.data.action === "string" ? parsed.data.action : "upsert";
  const entries: LibraryInput[] = Array.isArray(parsed.data.items)
    ? (parsed.data.items as LibraryInput[])
    : [{ malId: parsed.data.malId, ...(parsed.data as LibraryInput) }];

  if (entries.length === 0 || entries.length > 80) {
    return NextResponse.json({ error: "Jumlah item harus 1 sampai 80" }, { status: 400 });
  }

  if (action === "remove") {
    const ids = entries
      .map((entry) => Number(entry.malId))
      .filter((id) => Number.isInteger(id) && id > 0);
    if (ids.length === 0) {
      return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
    }
    const { error } = await supabase
      .from("anime_hub_watchlist")
      .delete()
      .eq("user_id", user.id)
      .in("mal_id", ids);
    if (error) return NextResponse.json({ error: "Gagal menghapus pustaka" }, { status: 500 });
    await recordLibraryEvent(supabase, user.id, "library_remove", ids);
    return NextResponse.json({ success: true, removed: ids });
  }

  if (action !== "upsert" && action !== "import") {
    return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
  }

  const ids: number[] = [];
  for (const entry of entries) {
    const malId = Number(entry.malId);
    if (!Number.isInteger(malId) || malId <= 0 || malId > 2000000) {
      return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
    }
    ids.push(malId);
  }

  const { data: existing, error: existingError } = await supabase
    .from("anime_hub_watchlist")
    .select("mal_id, status, current_episode, score, is_favorite")
    .eq("user_id", user.id)
    .in("mal_id", ids);

  if (existingError && isSupabaseSchemaMissingError(existingError)) {
    return NextResponse.json(
      { error: "Tabel pustaka belum tersedia. Jalankan migrasi 024." },
      { status: 503 }
    );
  }

  const existingByMalId = new Map<number, Record<string, unknown>>();
  for (const row of existing ?? []) {
    existingByMalId.set(Number(row.mal_id), row as Record<string, unknown>);
  }

  const now = new Date().toISOString();
  const rows = [];
  for (const entry of entries) {
    const malId = Number(entry.malId);
    // Impor lokal hanya menambah item yang belum ada, agar progres awan tidak tertimpa.
    if (action === "import" && existingByMalId.has(malId)) continue;
    const patch = toPatch(entry);
    if (!patch || Object.keys(patch).length === 0) {
      return NextResponse.json({ error: "Perubahan pustaka tidak valid" }, { status: 400 });
    }
    const previous = existingByMalId.get(malId) ?? {};
    rows.push({
      user_id: user.id,
      mal_id: malId,
      status: (patch.status as string | undefined) ?? (previous.status as string | undefined) ?? "plan_to_watch",
      current_episode:
        (patch.current_episode as number | undefined) ??
        (previous.current_episode as number | undefined) ??
        0,
      score:
        "score" in patch ? patch.score : (previous.score as number | null | undefined) ?? null,
      is_favorite:
        (patch.is_favorite as boolean | undefined) ??
        (previous.is_favorite as boolean | undefined) ??
        false,
      last_watched_at:
        (patch.last_watched_at as string | undefined) ??
        (previous.last_watched_at as string | undefined) ??
        null,
      updated_at: now,
    });
  }

  // Hindari dua baris untuk mal_id yang sama dalam satu perintah upsert.
  const dedupedRows = Array.from(
    new Map(rows.map((row) => [row.mal_id, row])).values()
  );

  const { error } = await supabase
    .from("anime_hub_watchlist")
    .upsert(dedupedRows, { onConflict: "user_id,mal_id" });

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return NextResponse.json(
        { error: "Tabel pustaka belum tersedia. Jalankan migrasi 024." },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Gagal menyimpan pustaka" }, { status: 500 });
  }

  await recordLibraryEvent(
    supabase,
    user.id,
    action === "import" ? "library_add" : "library_update",
    dedupedRows.map((row) => Number(row.mal_id))
  );

  return NextResponse.json({ success: true, count: rows.length }, { status: 201 });
}
