import { NextRequest, NextResponse } from "next/server";
import { getNeonSql, isNeonConfigured } from "@/lib/neon/server";
import { ensureAnimeHubTables } from "@/lib/anime-hub-tables";
import { recordSourceBlock } from "@/lib/anime-stream/source-blocks";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

    const provider = typeof body.provider === "string" ? body.provider.trim().slice(0, 60) : "";
    const sourceLabel =
      typeof body.sourceLabel === "string" ? body.sourceLabel.trim().slice(0, 120) : "";
    const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "";
    const episode = Number(body.episode);
    const animeId = Number(body.animeId);

    if (!provider && !sourceLabel) {
      return NextResponse.json({ error: "Sumber tidak dikenal." }, { status: 400 });
    }

    if (!isNeonConfigured()) {
      return NextResponse.json({ ok: true, stored: false });
    }

    const supabase = isSupabaseConfigured() ? await createClient() : null;
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;
    const rateLimited = await enforceRateLimit(
      request,
      USER_MUTATION_RATE_LIMIT,
      user?.id ?? null
    );
    if (rateLimited) return rateLimited;

    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);

    await sql`
      INSERT INTO anime_source_reports (id, anime_id, provider, source_label, episode, reason)
      VALUES (
        ${crypto.randomUUID()},
        ${Number.isFinite(animeId) && animeId > 0 ? Math.trunc(animeId) : null},
        ${provider || sourceLabel},
        ${sourceLabel || provider},
        ${Number.isFinite(episode) && episode > 0 ? Math.trunc(episode) : null},
        ${reason || "episode tidak dapat diputar"}
      )
    `;

    if (Number.isFinite(animeId) && animeId > 0) {
      void recordSourceBlock(animeId, sourceLabel || provider, reason || "salah putar").catch(() => {});
    }

    return NextResponse.json({ ok: true, stored: true });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan laporan." }, { status: 500 });
  }
}
