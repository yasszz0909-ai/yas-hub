/**
 * Tabel pendukung AnimeHub di database Neon.
 * Dibuat dengan CREATE TABLE IF NOT EXISTS agar aman dijalankan berulang.
 */
export async function ensureAnimeHubTables(sql: any): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS anime_source_checks (
      id TEXT PRIMARY KEY,
      checked_at TIMESTAMPTZ DEFAULT NOW(),
      payload JSONB
    );
  `;

  // Riwayat cek sumber untuk tren 7 hari. Dibuat otomatis, tanpa migrasi.
  await sql`
    CREATE TABLE IF NOT EXISTS anime_source_check_history (
      id TEXT PRIMARY KEY,
      checked_at TIMESTAMPTZ DEFAULT NOW(),
      payload JSONB
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS anime_source_reports (
      id TEXT PRIMARY KEY,
      anime_id INTEGER,
      provider TEXT,
      source_label TEXT,
      episode INTEGER,
      reason TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS anime_player_errors (
      id TEXT PRIMARY KEY,
      code TEXT,
      source TEXT,
      episode INTEGER,
      anime_title TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS anime_view_stats (
      anime_id INTEGER NOT NULL,
      provider TEXT NOT NULL,
      title TEXT,
      views INTEGER DEFAULT 0,
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (anime_id, provider)
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS anime_source_health (
      source TEXT PRIMARY KEY,
      successes INTEGER NOT NULL DEFAULT 0,
      failures INTEGER NOT NULL DEFAULT 0,
      consecutive_failures INTEGER NOT NULL DEFAULT 0,
      disabled_until TIMESTAMPTZ,
      last_error TEXT,
      last_success_at TIMESTAMPTZ,
      last_failure_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS anime_stream_probe (
      url TEXT PRIMARY KEY,
      ok BOOLEAN NOT NULL,
      checked_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS anime_source_blocks (
      anime_id INTEGER NOT NULL,
      source TEXT NOT NULL,
      reason TEXT,
      hits INTEGER NOT NULL DEFAULT 1,
      until_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (anime_id, source)
    );
  `;
}
