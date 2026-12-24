import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { ensureAnimeHubTables } from "@/lib/anime-hub-tables";
import { readSafeJsonBody } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

interface PlayerErrorBody {
  code?: string;
  source?: string;
  episode?: number;
  animeTitle?: string;
}

/** Log error pemutar terstruktur: kode, sumber, episode, waktu. */
export async function POST(request: NextRequest) {
  try {
    const parsed = await readSafeJsonBody<PlayerErrorBody>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

    const code = (body.code || "unknown").trim().slice(0, 80);
    const source = (body.source || "unknown").trim().slice(0, 120);
    const episode = Number(body.episode);
    const animeTitle = (body.animeTitle || "").trim().slice(0, 200);

    if (!isNeonConfigured()) {
      return NextResponse.json({ ok: true, stored: false });
    }

    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);

    await sql`
      INSERT INTO anime_player_errors (id, code, source, episode, anime_title)
      VALUES (
        ${crypto.randomUUID()},
        ${code},
        ${source},
        ${Number.isFinite(episode) && episode > 0 ? Math.trunc(episode) : null},
        ${animeTitle || null}
      )
    `;

    return NextResponse.json({ ok: true, stored: true });
  } catch {
    return NextResponse.json({ ok: true, stored: false });
  }
}
