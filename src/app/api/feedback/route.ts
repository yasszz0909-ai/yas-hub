import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const parsedBody = await readSafeJsonBody<{
      name?: string;
      email?: string;
      message?: string;
    }>(request);
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.data;

    const message = (body.message || "").trim();
    if (message.length < 5) {
      return NextResponse.json(
        { error: "Pesan feedback minimal 5 karakter." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, received: true, stored: false });
    }

    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user?.id ?? null);
      if (rateLimited) return rateLimited;
      const { error } = await supabase.from("yas_feedback").insert({
        user_id: user?.id ?? null,
        name: body.name?.trim().slice(0, 120) || null,
        email: body.email?.trim().slice(0, 255) || null,
        message,
      });
      if (error) {
        if (isSupabaseSchemaMissingError(error)) {
          return NextResponse.json({
            ok: true,
            received: true,
            stored: false,
            message: "Tabel yas_feedback belum tersedia.",
          });
        }
        return NextResponse.json(
          { error: "Gagal menyimpan feedback." },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, received: true, stored: true });
    } catch {
      return NextResponse.json({ ok: true, received: true, stored: false });
    }
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
}