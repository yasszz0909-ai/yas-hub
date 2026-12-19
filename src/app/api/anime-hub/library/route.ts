import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const ANIME_HUB_TABLES = {
  watchlist: "anime_hub_watchlist",
  favorites: "anime_hub_favorites",
  history: "anime_hub_history",
} as const;

const KINDS = ["watchlist", "favorites", "history"] as const;
const ACTIONS = ["add", "remove", "progress"] as const;
const PROVIDERS = ["anilist", "jikan"] as const;
const SENSITIVE_KEY_PATTERN =
  /^(password|token|access_token|refresh_token|secret|api_key|service_role|authorization|cookie)$/i;

type Row = Record<string, unknown>;

function mapItem(row: Row) {
  return {
    animeId: Number(row.anime_id),
    provider: row.provider === "jikan" ? "jikan" : "anilist",
    title: typeof row.title === "string" ? row.title : "",
    coverImage: typeof row.cover_image === "string" ? row.cover_image : undefined,
    episodeLabel: typeof row.episode_label === "string" ? row.episode_label : undefined,
    positionSeconds:
      typeof row.position_seconds === "number" ? row.position_seconds : undefined,
    updatedAt:
      typeof row.watched_at === "string"
        ? row.watched_at
        : typeof row.created_at === "string"
          ? row.created_at
          : undefined,
  };
}

function emptyLibrary() {
  return { watchlist: [], favorites: [], history: [] };
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      ...emptyLibrary(),
      configured: false,
      schemaReady: false,
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const [watchlistRes, favoritesRes, historyRes] = await Promise.all([
      supabase
        .from(ANIME_HUB_TABLES.watchlist)
        .select("anime_id, provider, title, cover_image, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from(ANIME_HUB_TABLES.favorites)
        .select("anime_id, provider, title, cover_image, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from(ANIME_HUB_TABLES.history)
        .select("anime_id, provider, title, cover_image, episode_label, position_seconds, watched_at")
        .eq("user_id", user.id)
        .order("watched_at", { ascending: false })
        .limit(200),
    ]);

    const firstError = watchlistRes.error || favoritesRes.error || historyRes.error;
    if (firstError) {
      if (isSupabaseSchemaMissingError(firstError)) {
        return NextResponse.json({
          ...emptyLibrary(),
          configured: true,
          schemaReady: false,
          message:
            "Tabel data pengguna AnimeHub belum tersedia. Jalankan supabase/anime-hub-user-data.proposed.sql setelah ditinjau.",
        });
      }
      return NextResponse.json({ error: "Gagal memuat data akun AnimeHub" }, { status: 500 });
    }

    return NextResponse.json({
      watchlist: (watchlistRes.data ?? []).map((row) => mapItem(row as Row)),
      favorites: (favoritesRes.data ?? []).map((row) => mapItem(row as Row)),
      history: (historyRes.data ?? []).map((row) => mapItem(row as Row)),
      configured: true,
      schemaReady: true,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    );
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const parsed = await readSafeJsonBody<{
      kind?: unknown;
      action?: unknown;
      item?: unknown;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const kind = typeof parsed.data.kind === "string" ? parsed.data.kind : "";
    const action = typeof parsed.data.action === "string" ? parsed.data.action : "";
    if (!(KINDS as readonly string[]).includes(kind)) {
      return NextResponse.json({ error: "Jenis data tidak valid" }, { status: 400 });
    }
    if (!(ACTIONS as readonly string[]).includes(action)) {
      return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
    }
    if (kind !== "history" && action === "progress") {
      return NextResponse.json({ error: "Aksi progress hanya untuk riwayat" }, { status: 400 });
    }

    const rawItem = parsed.data.item;
    if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
      return NextResponse.json({ error: "Item tidak valid" }, { status: 400 });
    }
    const item = rawItem as Record<string, unknown>;

    // Reject any attempt to inject sensitive-looking keys.
    for (const key of Object.keys(item)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        return NextResponse.json({ error: "Field sensitif tidak diizinkan" }, { status: 400 });
      }
    }

    const animeId = item.animeId;
    const provider = item.provider;
    const title = typeof item.title === "string" ? item.title.trim() : "";
    const coverImage =
      typeof item.coverImage === "string" && /^https:\/\//.test(item.coverImage)
        ? item.coverImage.slice(0, 500)
        : null;
    const episodeLabel =
      typeof item.episodeLabel === "string" ? item.episodeLabel.trim().slice(0, 120) : null;
    const positionSeconds =
      typeof item.positionSeconds === "number" && Number.isFinite(item.positionSeconds) && item.positionSeconds >= 0
        ? Math.floor(item.positionSeconds)
        : null;

    if (
      typeof animeId !== "number" ||
      !Number.isInteger(animeId) ||
      animeId <= 0 ||
      animeId > 2_000_000_000
    ) {
      return NextResponse.json({ error: "animeId tidak valid" }, { status: 400 });
    }
    if (typeof provider !== "string" || !(PROVIDERS as readonly string[]).includes(provider)) {
      return NextResponse.json({ error: "provider tidak valid" }, { status: 400 });
    }
    if (title.length < 1 || title.length > 300) {
      return NextResponse.json({ error: "Judul tidak valid" }, { status: 400 });
    }

    const table = ANIME_HUB_TABLES[kind as keyof typeof ANIME_HUB_TABLES];

    if (action === "remove") {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq("user_id", user.id)
        .eq("provider", provider)
        .eq("anime_id", animeId);

      if (error) {
        if (isSupabaseSchemaMissingError(error)) {
          return NextResponse.json(
            { error: "Tabel data pengguna AnimeHub belum tersedia.", schemaReady: false },
            { status: 503 }
          );
        }
        return NextResponse.json({ error: "Gagal menghapus data" }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    const baseRow = {
      user_id: user.id,
      anime_id: animeId,
      provider,
      title: title.slice(0, 300),
      cover_image: coverImage,
    };

    const row =
      kind === "history"
        ? {
            ...baseRow,
            episode_label: episodeLabel,
            position_seconds: positionSeconds ?? 0,
            watched_at: new Date().toISOString(),
          }
        : baseRow;

    const { error } = await supabase
      .from(table)
      .upsert(row, { onConflict: "user_id,provider,anime_id", ignoreDuplicates: false });

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel data pengguna AnimeHub belum tersedia.", schemaReady: false },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 });
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
