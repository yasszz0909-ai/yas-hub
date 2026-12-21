import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isNeonConfigured()) {
    return NextResponse.json(
      { error: "Database tidak dikonfigurasi" },
      { status: 503 }
    );
  }

  try {
    const sql = getNeonSql();
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action"); // "read" | "dismiss"
    const userId = searchParams.get("user_id");

    if (!action || !userId) {
      return NextResponse.json({ error: "Parameter tidak lengkap" }, { status: 400 });
    }

    if (action === "read") {
      await sql`
        INSERT INTO announcement_reads (announcement_id, user_id, read_at)
        VALUES (${id}, ${userId}, NOW())
        ON CONFLICT (announcement_id, user_id) DO NOTHING
      `;
      return NextResponse.json({ success: true });
    }

    if (action === "dismiss") {
      await sql`
        INSERT INTO announcement_dismisses (announcement_id, user_id, dismissed_at)
        VALUES (${id}, ${userId}, NOW())
        ON CONFLICT (announcement_id, user_id) DO NOTHING
      `;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
