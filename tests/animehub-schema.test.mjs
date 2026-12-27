import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(
  new URL("../supabase/migrations/20270102_028_animehub_v2.sql", import.meta.url),
  "utf8"
);

const tables = [
  "anime",
  "anime_source",
  "anime_episode",
  "anime_stream",
  "anime_sync_state",
  "anime_sync_run",
];

test("AnimeHub v2 tables are server-only", () => {
  for (const table of tables) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security;`));
    assert.match(sql, new RegExp(`alter table public\\.${table} force row level security;`));
    assert.match(
      sql,
      new RegExp(`revoke all on table public\\.${table} from public, anon, authenticated;`)
    );
    assert.match(sql, new RegExp(`grant all on table public\\.${table} to service_role;`));
  }
});

test("AnimeHub v2 never grants table access to public roles", () => {
  assert.doesNotMatch(sql, /grant all on table public\.[a-z_]+ to (anon|authenticated)/i);
});
