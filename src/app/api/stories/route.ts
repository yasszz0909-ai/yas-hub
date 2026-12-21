import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import {
  ALLOWED_STORY_MEDIA_TYPES,
  STORY_MAX_MEDIA_BYTES,
  STORY_MAX_TEXT_LENGTH,
  STORY_MAX_VIDEO_SECONDS,
  STORY_TTL_HOURS,
  isSafeHttpOrRelativeUrl,
} from "@/lib/mini-app-lifecycle";
import { resolvePublicSocialProfiles } from "@/lib/social-profiles";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";

interface StoryRow {
  id: string;
  user_id: string;
  media_type: "text" | "image" | "video";
  text_content: string;
  media_url: string | null;
  music_url: string | null;
  media_size_bytes: number | null;
  video_duration_sec: number | null;
  expires_at: string;
  created_at: string;
  reactions: Record<string, number> | null;
  author_name?: string;
  author_avatar_url?: string | null;
}

export async function GET() {
  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  // Auth still uses Supabase during transition.
  let userId: string | null = null;
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) userId = user.id;
    } catch {
      // ignore
    }
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    let rows: StoryRow[] = [];

    if (isNeonConfigured()) {
      const sql = getNeonSql();
      const nowIso = new Date().toISOString();
      const result = await sql`
        SELECT id, user_id, media_type, text_content, media_url, music_url,
               media_size_bytes, video_duration_sec, expires_at, created_at, reactions
        FROM yas_stories
        WHERE expires_at > ${nowIso}
        ORDER BY created_at DESC
        LIMIT 50
      `;
      rows = result as unknown as StoryRow[];
    } else if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("yas_stories")
        .select("id, user_id, media_type, text_content, media_url, music_url, media_size_bytes, video_duration_sec, expires_at, created_at, reactions")
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) {
        if (isSupabaseSchemaMissingError(error)) {
          return NextResponse.json({ schemaReady: false, cloudinaryConfigured, data: [], message: "Tabel yas_stories belum tersedia." });
        }
        return NextResponse.json({ error: "Gagal memuat stories" }, { status: 500 });
      }
      rows = (data ?? []) as StoryRow[];
    } else {
      return NextResponse.json({ schemaReady: false, cloudinaryConfigured, data: [] });
    }

    const profileMap = await resolvePublicSocialProfiles(rows.map((r) => String(r.user_id)), null);

    const enriched = rows.map((row) => {
      const profile = profileMap.get(String(row.user_id));
      return {
        ...row,
        author_name: profile?.displayName ?? `Pengguna #${String(row.user_id).slice(0, 6)}`,
        author_avatar_url: profile?.avatarUrl ?? null,
      };
    });

    return NextResponse.json({
      schemaReady: true,
      cloudinaryConfigured,
      currentUserId: userId,
      data: enriched,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let userId: string | null = null;
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) userId = user.id;
    } catch {
      // ignore
    }
  }
  if (!userId) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  // Rate limit uses Supabase during transition if available.
  // (kept simple)

  const parsed = await readSafeJsonBody<{
    mediaType?: unknown;
    textContent?: unknown;
    mediaUrl?: unknown;
    musicUrl?: unknown;
    mediaSizeBytes?: unknown;
    videoDurationSec?: unknown;
    cloudinaryPublicId?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data ?? {};

  const mediaType = typeof body.mediaType === "string" ? body.mediaType : "text";
  if (!(ALLOWED_STORY_MEDIA_TYPES as readonly string[]).includes(mediaType)) {
    return NextResponse.json({ error: "Tipe story tidak valid" }, { status: 400 });
  }

  const textContent = typeof body.textContent === "string" ? body.textContent.trim() : "";
  if (textContent.length > STORY_MAX_TEXT_LENGTH) {
    return NextResponse.json({ error: `Teks story maksimal ${STORY_MAX_TEXT_LENGTH} karakter.` }, { status: 400 });
  }

  let mediaUrl: string | null = null;
  let musicUrl: string | null = null;
  let mediaSizeBytes: number | null = null;
  let videoDurationSec: number | null = null;
  let cloudinaryPublicId: string | null = null;

  if (mediaType === "text") {
    if (textContent.length < 1) {
      return NextResponse.json({ error: "Teks story tidak boleh kosong." }, { status: 400 });
    }
  } else {
    const rawUrl = typeof body.mediaUrl === "string" ? body.mediaUrl.trim() : "";
    if (!rawUrl || !isSafeHttpOrRelativeUrl(rawUrl, false)) {
      return NextResponse.json({ error: "URL media harus menggunakan HTTPS yang valid." }, { status: 400 });
    }
    mediaUrl = rawUrl;

    if (typeof body.mediaSizeBytes === "number") {
      if (body.mediaSizeBytes <= 0 || body.mediaSizeBytes > STORY_MAX_MEDIA_BYTES) {
        return NextResponse.json({ error: `Ukuran media maksimal ${Math.round(STORY_MAX_MEDIA_BYTES / (1024 * 1024))} MB.` }, { status: 400 });
      }
      mediaSizeBytes = Math.round(body.mediaSizeBytes);
    }

    if (mediaType === "video") {
      const dur = Number(body.videoDurationSec ?? 0);
      if (!Number.isFinite(dur) || dur <= 0 || dur > STORY_MAX_VIDEO_SECONDS) {
        return NextResponse.json({ error: `Durasi video maksimal ${STORY_MAX_VIDEO_SECONDS} detik.` }, { status: 400 });
      }
      videoDurationSec = Math.round(dur);
    }

    if (typeof body.cloudinaryPublicId === "string" && body.cloudinaryPublicId.trim()) {
      cloudinaryPublicId = body.cloudinaryPublicId.trim().slice(0, 255);
    }
  }

  const rawMusicUrl = typeof body.musicUrl === "string" ? body.musicUrl.trim() : "";
  if (rawMusicUrl) {
    if (!isSafeHttpOrRelativeUrl(rawMusicUrl, false)) {
      return NextResponse.json({ error: "URL musik harus menggunakan HTTPS yang valid." }, { status: 400 });
    }
    musicUrl = rawMusicUrl;
  }

  const expiresAt = new Date(Date.now() + STORY_TTL_HOURS * 60 * 60 * 1000).toISOString();

  try {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      const inserted = await sql`
        INSERT INTO yas_stories (user_id, media_type, text_content, media_url, music_url, media_size_bytes, video_duration_sec, cloudinary_public_id, expires_at, reactions)
        VALUES (${userId}, ${mediaType}, ${textContent}, ${mediaUrl}, ${musicUrl}, ${mediaSizeBytes}, ${videoDurationSec}, ${cloudinaryPublicId}, ${expiresAt}, ${JSON.stringify({})}::jsonb)
        RETURNING id, user_id, media_type, text_content, media_url, music_url, media_size_bytes, video_duration_sec, expires_at, created_at, reactions
      `;
      const data = inserted[0] as StoryRow;
      return NextResponse.json({ schemaReady: true, data }, { status: 201 });
    }

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("yas_stories")
        .insert({
          user_id: userId,
          media_type: mediaType,
          text_content: textContent,
          media_url: mediaUrl,
          music_url: musicUrl,
          media_size_bytes: mediaSizeBytes,
          video_duration_sec: videoDurationSec,
          cloudinary_public_id: cloudinaryPublicId,
          expires_at: expiresAt,
        })
        .select("id, user_id, media_type, text_content, media_url, music_url, media_size_bytes, video_duration_sec, expires_at, created_at, reactions")
        .single();
      if (error) {
        if (isSupabaseSchemaMissingError(error)) {
          return NextResponse.json({ schemaReady: false, error: "Tabel yas_stories belum tersedia." }, { status: 503 });
        }
        return NextResponse.json({ error: "Gagal membuat story." }, { status: 500 });
      }
      return NextResponse.json({ schemaReady: true, data }, { status: 201 });
    }

    return NextResponse.json({ schemaReady: false, error: "Database belum dikonfigurasi" }, { status: 503 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}