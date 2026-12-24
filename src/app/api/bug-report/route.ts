import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  enforceRateLimit,
  isSupabaseSchemaMissingError,
  readSafeJsonBody,
} from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";
import { sendAdminWebhook } from "@/lib/admin-webhooks";

export async function POST(request: NextRequest) {
  try {
    const parsedBody = await readSafeJsonBody<{
      title?: string;
      description?: string;
      steps?: string;
      url?: string;
    }>(request);
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.data;

    const title = (body.title || "").trim();
    const description = (body.description || "").trim();
    if (title.length < 3 || description.length < 10) {
      return NextResponse.json(
        { error: "Judul minimal 3 karakter dan deskripsi minimal 10 karakter." },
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
      const { error } = await supabase.from("yas_bug_reports").insert({
        user_id: user?.id ?? null,
        title: title.slice(0, 200),
        description: description.slice(0, 4000),
        steps: body.steps?.trim().slice(0, 4000) || null,
        url: body.url?.trim() || null,
      });
      if (error) {
        if (isSupabaseSchemaMissingError(error)) {
          return NextResponse.json({
            ok: true,
            received: true,
            stored: false,
            message: "Tabel yas_bug_reports belum tersedia.",
          });
        }
        return NextResponse.json(
          { error: "Gagal menyimpan laporan." },
          { status: 500 }
        );
      }
      await sendAdminWebhook("bug_report.created", {
        title: title.slice(0, 200),
        hasUser: Boolean(user?.id),
        url: body.url?.slice(0, 500) ?? null,
      });
      return NextResponse.json({ ok: true, received: true, stored: true });
    } catch {
      return NextResponse.json({ ok: true, received: true, stored: false });
    }
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }
}