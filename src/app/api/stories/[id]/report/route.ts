import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }
    const body = (await request.json().catch(() => ({}))) as {
      reason?: string;
    };
    const reason = (body.reason || "").trim();
    if (reason.length < 3) {
      return NextResponse.json(
        { error: "Alasan laporan minimal 3 karakter." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, storyId: id, received: true, stored: false });
    }

    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
      }
      const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
      if (rateLimited) return rateLimited;
      const { error } = await supabase.from("yas_story_reports").insert({
        story_id: id,
        reporter_id: user.id,
        reason: reason.slice(0, 500),
      });
      if (error) {
        if (isSupabaseSchemaMissingError(error)) {
          return NextResponse.json({
            ok: true,
            storyId: id,
            received: true,
            stored: false,
            message: "Tabel yas_story_reports belum tersedia.",
          });
        }
        return NextResponse.json(
          { error: "Gagal menyimpan laporan." },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, storyId: id, received: true, stored: true });
    } catch {
      return NextResponse.json({ ok: true, storyId: id, received: true, stored: false });
    }
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
}