import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, data: [] });
  }
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    // Explicit membership check (in addition to RLS membership-only policies)
    const { data: membership } = await supabase
      .from("conversation_members")
      .select("user_id")
      .eq("conversation_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!membership) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_id, body, status, read_at, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true })
      .limit(100);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, data: [] });
      }
      return NextResponse.json({ error: "Gagal memuat pesan" }, { status: 500 });
    }

    // Mark incoming unread messages as read
    const nowIso = new Date().toISOString();
    await supabase
      .from("messages")
      .update({ status: "read", read_at: nowIso })
      .eq("conversation_id", id)
      .neq("sender_id", user.id)
      .eq("status", "sent");

    await supabase
      .from("conversation_members")
      .update({ last_read_at: nowIso })
      .eq("conversation_id", id)
      .eq("user_id", user.id);

    return NextResponse.json({ schemaReady: true, data: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const { data: membership } = await supabase
      .from("conversation_members")
      .select("user_id")
      .eq("conversation_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!membership) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    const parsed = await readSafeJsonBody<{ body?: unknown }>(request);
    if (!parsed.ok) return parsed.response;

    const bodyText = typeof parsed.data?.body === "string" ? parsed.data.body.trim() : "";
    if (bodyText.length < 1 || bodyText.length > 2000) {
      return NextResponse.json(
        { error: "Pesan harus berisi 1–2000 karakter." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: id,
        sender_id: user.id,
        body: bodyText,
        status: "sent",
      })
      .select("id, conversation_id, sender_id, body, status, read_at, created_at")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, error: "Tabel chat belum tersedia." }, { status: 503 });
      }
      if (error.code === "42501") {
        return NextResponse.json(
          { error: "Pesan tidak dapat dikirim karena salah satu pengguna telah memblokir." },
          { status: 403 }
        );
      }
      return NextResponse.json({ error: "Gagal mengirim pesan." }, { status: 500 });
    }

    await supabase
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", id);

    // Notify peer (best-effort)
    const { data: peer } = await supabase
      .from("conversation_members")
      .select("user_id")
      .eq("conversation_id", id)
      .neq("user_id", user.id)
      .maybeSingle();

    if (peer?.user_id) {
      await supabase.from("notifications").insert({
        user_id: peer.user_id,
        type: "chat",
        title: "Pesan pribadi baru",
        body: "Anda menerima pesan baru di Chat Pribadi Yas-Hub.",
        action_url: "/chat",
      });
    }

    return NextResponse.json({ schemaReady: true, data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
