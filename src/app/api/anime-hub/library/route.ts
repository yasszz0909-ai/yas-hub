import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { isSupabaseSchemaMissingError, enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import {
  isMetadataProvider,
  isWatchStatus,
  type LibraryItem,
  type WatchStatus,
} from "@/mini-apps/anime-hub/types";

interface LibraryMutationPayload {
  kind?: "watchlist" | "favorites" | "history";
  action?: "add" | "remove" | "progress" | "status";
  item?: {
    status?: string;
    episodesWatched?: number;
    animeId?: number;
    provider?: string;
    sourceProvider?: string;
    title?: string;
    coverImage?: string;
    episodeLabel?: string;
    positionSeconds?: number;
  };
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      schemaReady: false,
      status: "not-configured",
      watchlist: [],
      favorites: [],
      history: [],
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          configured: true,
          schemaReady: true,
          status: "need-login",
          watchlist: [],
          favorites: [],
          history: [],
        },
        { status: 401 }
      );
    }

    const [watchlistRes, favoritesRes, historyRes] = await Promise.all([
      supabase
        .from("anime_hub_watchlist")
        .select("anime_id, provider, title, cover_image, created_at, status, episodes_watched")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("anime_hub_favorites")
        .select("anime_id, provider, title, cover_image, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("anime_hub_history")
        .select("anime_id, provider, title, cover_image, episode_label, position_seconds, watched_at")
        .eq("user_id", user.id)
        .order("watched_at", { ascending: false })
        .limit(30),
    ]);

    if (
      isSupabaseSchemaMissingError(watchlistRes.error) ||
      isSupabaseSchemaMissingError(favoritesRes.error) ||
      isSupabaseSchemaMissingError(historyRes.error)
    ) {
      const firstError = watchlistRes.error || favoritesRes.error || historyRes.error;
      console.error("AnimeHub library schema missing:", firstError);
      return NextResponse.json({
        configured: true,
        schemaReady: false,
        status: "table-missing",
        watchlist: [],
        favorites: [],
        history: [],
        detail: {
          project: process.env.NEXT_PUBLIC_SUPABASE_URL ?? null,
          code: firstError?.code ?? null,
          message: firstError?.message ?? null,
        },
      });
    }

    const readError = watchlistRes.error || favoritesRes.error || historyRes.error;
    if (readError) {
      // Kolom status dari migrasi 017: bila belum terpasang, beri pesan jelas.
      const columnMissing = (readError as { code?: string }).code === "42703";
      console.error("AnimeHub library read failed:", readError);
      return NextResponse.json(
        {
          configured: true,
          schemaReady: false,
          status: columnMissing ? "table-missing" : "server-error",
          watchlist: [],
          favorites: [],
          history: [],
          detail: {
            code: readError.code ?? null,
            message: columnMissing
              ? "Kolom status watchlist belum ada (migrasi 017)."
              : readError.message ?? null,
          },
        },
        { status: columnMissing ? 200 : 500 }
      );
    }

    const watchlist: LibraryItem[] = (watchlistRes.data ?? []).map((row) => ({
      animeId: row.anime_id,
      provider: row.provider,
      title: row.title,
      coverImage: row.cover_image,
      updatedAt: row.created_at,
      watchStatus: isWatchStatus(row.status) ? row.status : "planned",
      episodesWatched:
        typeof row.episodes_watched === "number" ? Math.max(0, row.episodes_watched) : 0,
    }));

    const favorites: LibraryItem[] = (favoritesRes.data ?? []).map((row) => ({
      animeId: row.anime_id,
      provider: row.provider,
      title: row.title,
      coverImage: row.cover_image,
      updatedAt: row.created_at,
    }));

    const history: LibraryItem[] = (historyRes.data ?? []).map((row) => ({
      animeId: row.anime_id,
      provider: row.provider,
      title: row.title,
      coverImage: row.cover_image,
      episodeLabel: row.episode_label,
      positionSeconds: row.position_seconds,
      updatedAt: row.watched_at,
    }));

    return NextResponse.json({
      configured: true,
      schemaReady: true,
      status: "ok",
      watchlist,
      favorites,
      history,
    });
  } catch (error) {
    console.error("AnimeHub library read failed:", error);
    return NextResponse.json(
      { error: "Kesalahan server internal", configured: true, schemaReady: false, status: "server-error" },
      { status: 500 }
    );
  }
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
      return NextResponse.json({ error: "Harap masuk untuk menyimpan tontonan." }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const parsedPayload = await readSafeJsonBody<LibraryMutationPayload>(request);
    if (!parsedPayload.ok) return parsedPayload.response;
    const payload = parsedPayload.data;
    const { kind, action, item } = payload;

    if (!kind || !action || !item || typeof item.animeId !== "number" || !item.provider) {
      return NextResponse.json({ error: "Data mutasi tidak lengkap." }, { status: 400 });
    }

    // Provider harus salah satu dari daftar di types.ts, sama dengan aturan di database.
    if (!isMetadataProvider(item.provider)) {
      return NextResponse.json({ error: "Provider metadata tidak dikenal." }, { status: 400 });
    }

    const provider = item.provider;
    const sourceProvider = isMetadataProvider(item.sourceProvider) ? item.sourceProvider : provider;

    const tableName =
      kind === "watchlist"
        ? "anime_hub_watchlist"
        : kind === "favorites"
          ? "anime_hub_favorites"
          : "anime_hub_history";

    if (action === "remove") {
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq("user_id", user.id)
        .eq("provider", provider)
        .eq("anime_id", item.animeId);

      if (error && isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel belum dibuat di database. Skema menunggu konfirmasi.", status: "table-missing" },
          { status: 503 }
        );
      }
      if (error) {
        console.error("Error removing AnimeHub library item:", error);
        return NextResponse.json({ error: "Gagal menghapus data." }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    if (kind === "history") {
      const { error } = await supabase.from("anime_hub_history").upsert(
        {
          user_id: user.id,
          provider,
          source_provider: sourceProvider,
          anime_id: item.animeId,
          title: (item.title || "Anime").slice(0, 300),
          cover_image: item.coverImage || null,
          episode_label: (item.episodeLabel || "Video").slice(0, 120),
          position_seconds: Math.max(0, Math.round(item.positionSeconds ?? 0)),
          watched_at: new Date().toISOString(),
        },
        { onConflict: "user_id,provider,anime_id" }
      );

      if (error && isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel belum dibuat di database. Skema menunggu konfirmasi.", status: "table-missing" },
          { status: 503 }
        );
      }
      if (error) {
        console.error("Error saving AnimeHub history:", error);
        return NextResponse.json({ error: "Gagal menyimpan riwayat tontonan." }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "status") {
      if (kind !== "watchlist") {
        return NextResponse.json(
          { error: "Status tonton hanya berlaku untuk Watchlist." },
          { status: 400 }
        );
      }
      if (!isWatchStatus(item.status)) {
        return NextResponse.json({ error: "Status tonton tidak dikenal." }, { status: 400 });
      }
      const watchStatus: WatchStatus = item.status;
      const episodesWatched = Math.min(
        5000,
        Math.max(0, Math.trunc(Number(item.episodesWatched ?? 0)) || 0)
      );
      const { error } = await supabase
        .from("anime_hub_watchlist")
        .update({ status: watchStatus, episodes_watched: episodesWatched })
        .eq("user_id", user.id)
        .eq("provider", provider)
        .eq("anime_id", item.animeId);

      if (error && isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel belum dibuat di database. Skema menunggu konfirmasi.", status: "table-missing" },
          { status: 503 }
        );
      }
      if (error) {
        console.error("Error saving AnimeHub watch status:", error);
        const migration = (error as { code?: string }).code === "42703";
        return NextResponse.json(
          {
            error: migration
              ? "Kolom status belum ada. Jalankan migrasi 017 di Supabase."
              : "Gagal menyimpan status tonton.",
          },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true });
    }

    // watchlist or favorites
    const { error } = await supabase.from(tableName).upsert(
      {
        user_id: user.id,
        provider,
        source_provider: sourceProvider,
        anime_id: item.animeId,
        title: (item.title || "Anime").slice(0, 300),
        cover_image: item.coverImage || null,
        created_at: new Date().toISOString(),
      },
      { onConflict: "user_id,provider,anime_id" }
    );

    if (error && isSupabaseSchemaMissingError(error)) {
      return NextResponse.json(
        { error: "Tabel belum dibuat di database. Skema menunggu konfirmasi.", status: "table-missing" },
        { status: 503 }
      );
    }
    if (error) {
      console.error("Error saving AnimeHub library item:", error);
      return NextResponse.json({ error: "Gagal menyimpan data." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
