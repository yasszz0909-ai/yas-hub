import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export const dynamic = "force-dynamic";

/**
 * Ekspor data akun AnimeHub (Watchlist, Favorit, Riwayat) sebagai JSON.
 * Berkas ini boleh diimpor kembali lewat /api/anime-hub/library/import.
 */
export async function GET() {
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
      return NextResponse.json({ error: "Harap masuk untuk mengekspor data." }, { status: 401 });
    }

    const [watchlistRes, favoritesRes, historyRes] = await Promise.all([
      supabase
        .from("anime_hub_watchlist")
        .select("anime_id, provider, source_provider, title, cover_image, created_at, status, episodes_watched")
        .eq("user_id", user.id),
      supabase
        .from("anime_hub_favorites")
        .select("anime_id, provider, source_provider, title, cover_image, created_at")
        .eq("user_id", user.id),
      supabase
        .from("anime_hub_history")
        .select("anime_id, provider, source_provider, title, cover_image, episode_label, position_seconds, watched_at")
        .eq("user_id", user.id),
    ]);

    const firstError = watchlistRes.error || favoritesRes.error || historyRes.error;
    if (firstError) {
      console.error("AnimeHub export failed:", firstError);
      return NextResponse.json(
        { error: "Gagal mengekspor data akun.", code: firstError.code ?? null },
        { status: 500 }
      );
    }

    const payload = {
      app: "anime-hub",
      version: 1,
      exportedAt: new Date().toISOString(),
      watchlist: watchlistRes.data ?? [],
      favorites: favoritesRes.data ?? [],
      history: historyRes.data ?? [],
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="anime-hub-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("AnimeHub export error:", error);
    return NextResponse.json({ error: "Gagal mengekspor data akun." }, { status: 500 });
  }
}
