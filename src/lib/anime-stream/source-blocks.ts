/**
 * Blokir sumber per judul setelah laporan "salah putar".
 *
 * Satu laporan = blokir 24 jam. Dua laporan dari pengguna berbeda = 7 hari.
 * Resolver membaca daftar blokir dan melewati sumber tersebut.
 */

import { getNeonSql, isNeonConfigured } from "../neon/server";
import { ensureAnimeHubTables } from "../anime-hub-tables";

export async function getBlockedSources(animeId: number): Promise<Set<string>> {
  const result = new Set<string>();
  if (!animeId || animeId <= 0 || !isNeonConfigured()) return result;
  try {
    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    const rows = (await sql`
      SELECT source, until_at FROM anime_source_blocks
      WHERE anime_id = ${animeId} AND until_at > NOW()
    `) as Array<{ source: string }>;
    for (const row of rows) {
      const source = String(row.source ?? "").trim();
      if (source) result.add(source);
    }
  } catch {
    // Gagal DB: jangan blokir apa pun.
  }
  return result;
}

export async function recordSourceBlock(
  animeId: number,
  source: string,
  reason?: string
): Promise<void> {
  if (!animeId || animeId <= 0 || !source || !isNeonConfigured()) return;
  try {
    const sql = getNeonSql();
    await ensureAnimeHubTables(sql);
    const existing = (await sql`
      SELECT hits FROM anime_source_blocks
      WHERE anime_id = ${animeId} AND source = ${source}
    `) as Array<{ hits: number }>;
    const hits = (existing[0]?.hits ?? 0) + 1;
    const days = hits >= 2 ? 7 : 1;
    await sql`
      INSERT INTO anime_source_blocks (anime_id, source, reason, hits, until_at, created_at, updated_at)
      VALUES (
        ${animeId}, ${source}, ${reason ?? null}, ${hits},
        NOW() + (${days} || ' days')::interval, NOW(), NOW()
      )
      ON CONFLICT (anime_id, source) DO UPDATE SET
        hits = EXCLUDED.hits,
        reason = EXCLUDED.reason,
        until_at = EXCLUDED.until_at,
        updated_at = NOW()
    `;
  } catch {
    // Gagal DB: laporan tetap tersimpan di anime_source_reports.
  }
}