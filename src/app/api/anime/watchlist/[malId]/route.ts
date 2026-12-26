import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { isSupabaseSchemaMissingError } from "@/lib/api-utils";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ malId: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    );
  }

  const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const { malId } = await params;
    const id = Number(malId);
    if (!id || id <= 0) {
      return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
    }

    const { error } = await supabase
      .from("anime_hub_watchlist")
      .delete()
      .eq("user_id", user.id)
      .eq("mal_id", id);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel anime_hub_watchlist belum tersedia." },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal menghapus watchlist" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ malId: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi" },
      { status: 503 }
    );
  }

  const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Autentikasi diperlukan" }, { status: 401 });
    }

    const { malId } = await params;
    const id = Number(malId);
    if (!id || id <= 0) {
      return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
    }

    const parsed = await readSafeJsonBody<{
      status?: unknown;
      currentEpisode?: unknown;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const updates: Record<string, unknown> = {};

    if (parsed.data.status !== undefined) {
      const status = String(parsed.data.status);
      const validStatuses = ["watching", "completed", "dropped", "plan_to_watch"];
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
      }
      updates.status = status;
    }

    if (parsed.data.currentEpisode !== undefined) {
      const episode = Number(parsed.data.currentEpisode);
      if (!Number.isInteger(episode) || episode < 0) {
        return NextResponse.json({ error: "Episode tidak valid" }, { status: 400 });
      }
      updates.current_episode = episode;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Tidak ada field yang diupdate" }, { status: 400 });
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("anime_hub_watchlist")
      .update(updates)
      .eq("user_id", user.id)
      .eq("mal_id", id)
      .select("id, mal_id, status, current_episode, created_at, updated_at")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel anime_hub_watchlist belum tersedia." },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal memperbarui watchlist" }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Anime tidak ada di watchlist" }, { status: 404 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
