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

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ schemaReady: false, data: [], currentUserId: null });
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    // Strict membership-only query (RLS blocks non-members including Admins)
    const { data: memberships, error } = await supabase
      .from("conversation_members")
      .select("conversation_id, last_read_at, hidden_at")
      .eq("user_id", user.id)
      .is("hidden_at", null);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          schemaReady: false,
          currentUserId: user.id,
          data: [],
          message: "Tabel chat belum tersedia. Jalankan migrasi 20261218_012.",
        });
      }
      return NextResponse.json({ error: "Gagal memuat percakapan" }, { status: 500 });
    }

    const ids = (memberships ?? []).map((m) => String(m.conversation_id));
    if (ids.length === 0) {
      return NextResponse.json({ schemaReady: true, currentUserId: user.id, data: [] });
    }

    const { data: convs } = await supabase
      .from("conversations")
      .select("id, updated_at, created_at")
      .in("id", ids)
      .order("updated_at", { ascending: false });

    const { data: allMembers } = await supabase
      .from("conversation_members")
      .select("conversation_id, user_id")
      .in("conversation_id", ids);

    const items = (convs ?? []).map((conv) => {
      const peer = (allMembers ?? []).find(
        (m) => m.conversation_id === conv.id && m.user_id !== user.id
      );
      const myMem = (memberships ?? []).find((m) => m.conversation_id === conv.id);
      return {
        id: conv.id,
        peerUserId: peer?.user_id ?? null,
        lastReadAt: myMem?.last_read_at ?? null,
        updatedAt: conv.updated_at,
      };
    });

    return NextResponse.json({ schemaReady: true, currentUserId: user.id, data: items });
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

    const parsed = await readSafeJsonBody<{ peerUserId?: unknown }>(request);
    if (!parsed.ok) return parsed.response;

    const peerUserId =
      typeof parsed.data?.peerUserId === "string" ? parsed.data.peerUserId.trim() : "";
    if (!UUID_REGEX.test(peerUserId)) {
      return NextResponse.json({ error: "ID pengguna tujuan harus berupa UUID yang valid." }, { status: 400 });
    }
    if (peerUserId === user.id) {
      return NextResponse.json({ error: "Tidak dapat membuat percakapan dengan diri sendiri." }, { status: 400 });
    }

    const pairKey = [user.id, peerUserId].sort().join(":");

    const { data: existing, error: existingError } = await supabase
      .from("conversations")
      .select("id")
      .eq("direct_pair_key", pairKey)
      .maybeSingle();

    if (existingError && isSupabaseSchemaMissingError(existingError)) {
      return NextResponse.json({ schemaReady: false, error: "Tabel chat belum tersedia." }, { status: 503 });
    }

    if (existing) {
      // Unhide if caller had previously hidden it from their view
      await supabase
        .from("conversation_members")
        .update({ hidden_at: null })
        .eq("conversation_id", existing.id)
        .eq("user_id", user.id);
      return NextResponse.json({ schemaReady: true, data: { id: existing.id, peerUserId } });
    }

    const { data: created, error: createError } = await supabase
      .from("conversations")
      .insert({
        direct_pair_key: pairKey,
        created_by: user.id,
      })
      .select("id")
      .single();

    if (createError || !created) {
      if (isSupabaseSchemaMissingError(createError)) {
        return NextResponse.json({ schemaReady: false, error: "Tabel chat belum tersedia." }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal membuat percakapan." }, { status: 500 });
    }

    const { error: memberError } = await supabase.from("conversation_members").insert([
      { conversation_id: created.id, user_id: user.id },
      { conversation_id: created.id, user_id: peerUserId },
    ]);

    if (memberError) {
      return NextResponse.json({ error: "Gagal menambahkan anggota percakapan." }, { status: 500 });
    }

    return NextResponse.json(
      { schemaReady: true, data: { id: created.id, peerUserId } },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
