import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { ensureAnimeHubTables } from "@/lib/anime-hub-tables";
import { readSafeJsonBody } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

/** Statistik tontonan agregat anonim untuk bagian "Populer". */
export async function GET(request: NextRequest) {
  if (!isNeonConfigured()) {
    return NextResponse.json({ data: [] });
  }
  try {
    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    const limitRaw = Number(new URL(request.url).searchParams.get("limit") || "10");
    const limit = Number.isFinite(limitRaw) ? Math.min(30, Math.max(1, Math.trunc(limitRaw))) : 10;
    const rows = await sql`
      SELECT anime_id, provider, title, views
      FROM anime_view_stats
      ORDER BY views DESC, updated_at DESC
      LIMIT ${limit}
    `;
    return NextResponse.json({ data: rows });
  } catch {
    return NextResponse.json({ data: [] });
  }
}

/** Catat satu tontonan anonim (tanpa user id, IP, atau data pribadi). */
export async function POST(request: NextRequest) {
  try {
    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const animeId = Number(body.animeId);
    const provider = typeof body.provider === "string" ? body.provider.trim().slice(0, 40) : "";
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 200) : "";

    if (!Number.isFinite(animeId) || animeId <= 0 || !provider) {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    if (!isNeonConfigured()) {
      return NextResponse.json({ ok: true, stored: false });
    }

    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    await sql`
      INSERT INTO anime_view_stats (anime_id, provider, title, views)
      VALUES (${Math.trunc(animeId)}, ${provider}, ${title || null}, 1)
      ON CONFLICT (anime_id, provider)
      DO UPDATE SET views = anime_view_stats.views + 1, updated_at = NOW()
    `;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true, stored: false });
  }
}
