import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseSchemaMissingError } from "@/lib/api-utils";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      data: [],
      configured: false,
      schemaReady: false,
    });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const nowIso = new Date().toISOString();

    // RLS enforces target_role & published window on the DB side too.
    // Extra query guards ensure expired announcements are excluded consistently.
    const { data: announcements, error } = await supabase
      .from("announcements")
      .select(
        "id, title, content, severity, target_role, is_published, starts_at, ends_at, created_at, updated_at"
      )
      .eq("is_published", true)
      .or(`starts_at.is.null,starts_at.lte.${nowIso}`)
      .or(`ends_at.is.null,ends_at.gte.${nowIso}`)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return NextResponse.json({
          data: [],
          configured: true,
          schemaReady: false,
        });
      }
      return NextResponse.json(
        { error: "Gagal memuat pengumuman" },
        { status: 500 }
      );
    }

    const readIds = new Set<string>();
    if (user && announcements && announcements.length > 0) {
      const { data: reads, error: readErr } = await supabase
        .from("announcement_reads")
        .select("announcement_id")
        .eq("user_id", user.id)
        .in(
          "announcement_id",
          announcements.map((a) => a.id)
        );
      if (!readErr && reads) {
        for (const row of reads) {
          readIds.add(String(row.announcement_id));
        }
      }
    }

    const result = (announcements ?? []).map((item) => ({
      ...item,
      isRead: readIds.has(String(item.id)),
    }));

    return NextResponse.json({
      data: result,
      configured: true,
      schemaReady: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Kesalahan server internal" },
      { status: 500 }
    );
  }
}
