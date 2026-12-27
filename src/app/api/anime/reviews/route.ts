import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import {
  containsExplicitReviewText,
  isAdultOrExplicitContent,
} from "@/lib/anime/content-safety";

export const dynamic = "force-dynamic";

interface ReviewRow {
  id: string;
  user_id: string;
  mal_id: number;
  rating: number;
  body: string;
  is_spoiler: boolean;
  created_at: string;
  updated_at: string;
}

function publicName(userId: string): string {
  const suffix = createHash("sha256").update(userId).digest("hex").slice(0, 4);
  return `Penonton #${suffix}`;
}

function parseMalId(value: string | null): number | null {
  if (!value) return null;
  const malId = Number(value);
  return Number.isInteger(malId) && malId > 0 ? malId : null;
}

function toReview(row: ReviewRow, currentUserId?: string) {
  return {
    id: row.id,
    userId: publicName(row.user_id),
    displayName: publicName(row.user_id),
    rating: row.rating,
    body: row.body,
    isSpoiler: row.is_spoiler === true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isOwn: Boolean(currentUserId && currentUserId === row.user_id),
  };
}

async function isBlockedTitle(
  supabase: Awaited<ReturnType<typeof createClient>>,
  malId: number
): Promise<boolean> {
  const { data } = await supabase
    .from("anime_hub_catalog")
    .select("title_romaji, genres, rating")
    .eq("mal_id", malId)
    .maybeSingle();
  if (!data) return false;
  return isAdultOrExplicitContent({
    title: data.title_romaji,
    genres: data.genres ?? [],
    rating: data.rating ?? undefined,
  });
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      data: [],
      summary: { count: 0, average: null },
      authenticated: false,
      hasReviewed: false,
      schemaReady: false,
    });
  }

  const malId = parseMalId(new URL(request.url).searchParams.get("malId"));
  if (!malId) {
    return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (await isBlockedTitle(supabase, malId)) {
      return NextResponse.json({ error: "Judul tidak tersedia" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("anime_review")
      .select("id, user_id, mal_id, rating, body, is_spoiler, created_at, updated_at")
      .eq("mal_id", malId)
      .order("updated_at", { ascending: false })
      .limit(30);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          data: [],
          summary: { count: 0, average: null },
          authenticated: Boolean(user),
          hasReviewed: false,
          schemaReady: false,
        });
      }
      return NextResponse.json({ error: "Gagal memuat ulasan" }, { status: 500 });
    }

    const rows = (data ?? []) as ReviewRow[];
    const { data: ratingRows } = await supabase
      .from("anime_review")
      .select("rating")
      .eq("mal_id", malId)
      .limit(1000);
    const ratings = (ratingRows ?? [])
      .map((row) => Number(row.rating))
      .filter((rating) => Number.isFinite(rating));
    const average =
      ratings.length > 0
        ? Math.round((ratings.reduce((total, value) => total + value, 0) / ratings.length) * 10) / 10
        : null;

    return NextResponse.json({
      data: rows.map((row) => toReview(row, user?.id)),
      summary: { count: ratings.length, average },
      authenticated: Boolean(user),
      hasReviewed: rows.some((row) => row.user_id === user?.id),
      schemaReady: true,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT);
  if (rateLimited) return rateLimited;

  const parsed = await readSafeJsonBody<{
    malId?: unknown;
    rating?: unknown;
    body?: unknown;
    isSpoiler?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const malId = Number(parsed.data.malId);
  const rating = Number(parsed.data.rating);
  const body = typeof parsed.data.body === "string" ? parsed.data.body.trim() : "";
  const isSpoiler = parsed.data.isSpoiler === true;

  if (!Number.isInteger(malId) || malId <= 0) {
    return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    return NextResponse.json({ error: "Rating harus antara 1 sampai 10" }, { status: 400 });
  }
  if (body.length > 1000) {
    return NextResponse.json({ error: "Ulasan maksimal 1000 karakter" }, { status: 400 });
  }
  if (containsExplicitReviewText(body)) {
    return NextResponse.json(
      { error: "Ulasan mengandung konten yang tidak diizinkan." },
      { status: 400 }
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

    if (await isBlockedTitle(supabase, malId)) {
      return NextResponse.json({ error: "Judul tidak tersedia" }, { status: 404 });
    }

    const now = new Date().toISOString();
    const { error } = await supabase.from("anime_review").upsert(
      {
        user_id: user.id,
        mal_id: malId,
        rating,
        body,
        is_spoiler: isSpoiler,
        updated_at: now,
      },
      { onConflict: "user_id,mal_id" }
    );

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { error: "Tabel ulasan belum tersedia. Jalankan migrasi 024." },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal menyimpan ulasan" }, { status: 500 });
    }

    try {
      await supabase.from("anime_event").insert({
        user_id: user.id,
        event_type: "review_submit",
        mal_id: malId,
      });
    } catch {
      // Ulasan tetap tersimpan bila pencatatan event gagal.
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }

  const malId = parseMalId(new URL(request.url).searchParams.get("malId"));
  if (!malId) {
    return NextResponse.json({ error: "mal_id tidak valid" }, { status: 400 });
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

    const { error } = await supabase
      .from("anime_review")
      .delete()
      .eq("user_id", user.id)
      .eq("mal_id", malId);
    if (error) {
      return NextResponse.json({ error: "Gagal menghapus ulasan" }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
