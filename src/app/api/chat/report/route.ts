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
const VALID_REASONS = ["spam", "harassment", "impersonation", "abuse", "other"] as const;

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
      reportedUserId?: unknown;
      reason?: unknown;
      details?: unknown;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const reportedUserId =
      typeof parsed.data?.reportedUserId === "string" ? parsed.data.reportedUserId.trim() : "";
    const reason = typeof parsed.data?.reason === "string" ? parsed.data.reason : "other";
    const details =
      typeof parsed.data?.details === "string" ? parsed.data.details.trim().slice(0, 1000) : "";

    if (!UUID_REGEX.test(reportedUserId) || reportedUserId === user.id) {
      return NextResponse.json({ error: "ID pengguna yang dilaporkan tidak valid." }, { status: 400 });
    }
    if (!(VALID_REASONS as readonly string[]).includes(reason)) {
      return NextResponse.json({ error: "Alasan laporan tidak valid." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("user_reports")
      .insert({
        reporter_id: user.id,
        reported_user_id: reportedUserId,
        reason,
        details,
      })
      .select("id, status, created_at")
      .single();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({ schemaReady: false, error: "Skema laporan belum tersedia." }, { status: 503 });
      }
      return NextResponse.json({ error: "Gagal mengirim laporan." }, { status: 500 });
    }

    return NextResponse.json({ schemaReady: true, data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
