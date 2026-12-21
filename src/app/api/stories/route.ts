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

export async function GET() {
  const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      schemaReady: false,
      cloudinaryConfigured,
      data: [],
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from("yas_stories")
      .select(
        "id, user_id, media_type, text_content, media_url, music_url, media_size_bytes, video_duration_sec, expires_at, created_at, reactions"
      )
      .gt("expires_at", nowIso)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          schemaReady: false,
          cloudinaryConfigured,
          data: [],
          message: "Tabel yas_stories belum tersedia. Jalankan migrasi 20261218_011.",
        });
      }
      return NextResponse.json({ error: "Gagal memuat stories" }, { status: 500 });
    }

    const rows = data ?? [];
    const profileMap = await resolvePublicSocialProfiles(
      rows.map((row) => String(row.user_id)),
      user
    );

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
      currentUserId: user.id,
      data: enriched,
    });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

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
      return NextResponse.json(
        { error: `Teks story maksimal ${STORY_MAX_TEXT_LENGTH} karakter.` },
        { status: 400 }
      );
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
        return NextResponse.json(
          { error: "URL media harus menggunakan HTTPS yang valid." },
          { status: 400 }
        );
      }
      mediaUrl = rawUrl;

      if (typeof body.mediaSizeBytes === "number") {
        if (body.mediaSizeBytes <= 0 || body.mediaSizeBytes > STORY_MAX_MEDIA_BYTES) {
          return NextResponse.json(
            { error: `Ukuran media maksimal ${Math.round(STORY_MAX_MEDIA_BYTES / (1024 * 1024))} MB.` },
            { status: 400 }
          );
        }
        mediaSizeBytes = Math.round(body.mediaSizeBytes);
      }

      if (mediaType === "video") {
        const dur = Number(body.videoDurationSec ?? 0);
        if (!Number.isFinite(dur) || dur <= 0 || dur > STORY_MAX_VIDEO_SECONDS) {
          return NextResponse.json(
            { error: `Durasi video maksimal ${STORY_MAX_VIDEO_SECONDS} detik.` },
            { status: 400 }
          );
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
        return NextResponse.json(
          { error: "URL musik harus menggunakan HTTPS yang valid." },
          { status: 400 }
        );
      }
      musicUrl = rawMusicUrl;
    }

    const expiresAt = new Date(Date.now() + STORY_TTL_HOURS * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from("yas_stories")
      .insert({
        user_id: user.id,
        media_type: mediaType,
        text_content: textContent,
        media_url: mediaUrl,
        music_url: musicUrl,
        media_size_bytes: mediaSizeBytes,
        video_duration_sec: videoDurationSec,
        cloudinary_public_id: cloudinaryPublicId,
        expires_at: expiresAt,
      })
      .select(
        "id, user_id, media_type, text_content, media_url, music_url, media_size_bytes, video_duration_sec, expires_at, created_at, reactions"
      )
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json(
          { schemaReady: false, error: "Tabel yas_stories belum tersedia." },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: "Gagal membuat story." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
