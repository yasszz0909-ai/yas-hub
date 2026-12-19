import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ configured: false, data: { watchlist: [], favorites: [], history: [] } });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const { data, error } = await supabase
      .from("anime_user_library")
      .select("*")
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ configured: true, data: { watchlist: [], favorites: [], history: [] } });
    }

    const watchlist = (data ?? []).filter((item) => item.item_type === "watchlist");
    const favorites = (data ?? []).filter((item) => item.item_type === "favorite");
    const history = (data ?? []).filter((item) => item.item_type === "history");

    return NextResponse.json({ configured: true, data: { watchlist, favorites, history } });
  } catch {
    return NextResponse.json({ error: "Kesalahan server" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const body = await request.json().catch(() => ({}));
    const { itemType, animeId, title, coverUrl, episodeId, episodeNumber } = body as {
      itemType?: string;
      animeId?: string;
      title?: string;
      coverUrl?: string;
      episodeId?: string;
      episodeNumber?: number;
    };

    if (!itemType || !["watchlist", "favorite", "history"].includes(itemType)) {
      return NextResponse.json({ error: "Tipe item tidak valid" }, { status: 400 });
    }

    const { error } = await supabase.from("anime_user_library").upsert(
      {
        user_id: user.id,
        item_type: itemType,
        anime_id: animeId || "unknown",
        title: title || "Tanpa Judul",
        cover_url: coverUrl || null,
        episode_id: episodeId || null,
        episode_number: episodeNumber || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,item_type,anime_id" }
    );

    if (error) {
      return NextResponse.json({ error: "Gagal menyimpan ke perpustakaan anime" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server" }, { status: 500 });
  }
}
