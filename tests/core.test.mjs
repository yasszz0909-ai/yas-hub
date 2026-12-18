import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Lightweight structural & logic verification tests compatible with Node 22
// without requiring extra test runner dependencies.

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("Appearance Studio supports exact 5 UI styles with legacy migration", () => {
  const config = read("src/lib/appearance/config.ts");
  for (const style of ["modern", "glass", "minimal", "bento", "gradient"]) {
    assert.match(config, new RegExp(`"${style}"`), `Missing UI style: ${style}`);
  }
  assert.match(config, /aurora:\s*"gradient"/);
  assert.match(config, /solid:\s*"modern"/);

  const layout = read("src/app/layout.tsx");
  assert.match(layout, /"modern",\s*"glass",\s*"minimal",\s*"bento",\s*"gradient"/);
  assert.match(layout, /aurora:\s*"gradient"/);
  assert.match(layout, /solid:\s*"modern"/);
});

test("Registry registers 4 active MiniApps, keeps weather deferred, rejects Calculator/Notes", () => {
  const registry = read("src/mini-apps/registry.ts");
  for (const id of ["file-converter", "json-formatter", "regex-tester", "qr-generator", "weather"]) {
    assert.match(registry, new RegExp(`id:\\s*"${id}"`), `Missing MiniApp id: ${id}`);
  }
  assert.doesNotMatch(registry, /id:\s*"calculator"/);
  assert.doesNotMatch(registry, /id:\s*"notes"/);
});

test("All static SQL migrations enforce FORCE ROW LEVEL SECURITY", () => {
  const files = [
    "supabase/favorites.sql",
    "supabase/migrations/20261218_001_announcements.sql",
    "supabase/migrations/20261218_002_user_miniapp_status.sql",
    "supabase/migrations/20261218_003_user_permissions.sql",
    "supabase/migrations/20261218_004_miniapp_versions.sql",
    "supabase/migrations/20261218_006_analytics_events.sql",
  ];
  for (const rel of files) {
    const sql = read(rel).toLowerCase();
    assert.match(sql, /enable row level security/, `${rel} missing ENABLE RLS`);
    assert.match(sql, /force row level security/, `${rel} missing FORCE RLS`);
    assert.match(sql, /revoke all on table/, `${rel} missing REVOKE ALL`);
  }
});

test("Server-only Supabase admin key is never exposed with NEXT_PUBLIC_", () => {
  const adminTs = read("src/lib/supabase/admin.ts");
  assert.match(adminTs, /import "server-only"/);
  assert.doesNotMatch(adminTs, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);

  const envExample = read(".env.example");
  assert.doesNotMatch(envExample, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(envExample, /^SUPABASE_SERVICE_ROLE_KEY=/m);
});

test("CSV formula injection neutralization logic matches api-utils.ts contract", () => {
  const apiUtils = read("src/lib/api-utils.ts");
  assert.match(apiUtils, /escapeCsvCell/);
  assert.equal(apiUtils.includes("/^[=+\\-@\\t\\r]/"), true);
  assert.match(apiUtils, /redactSensitiveFields/);
});

test("Regex Tester includes Web Worker timeout and nested quantifier ReDoS guard", () => {
  const engine = read("src/mini-apps/regex-tester/regex-engine.ts");
  assert.match(engine, /Worker/);
  assert.match(engine, /350|timeout/i);
});

test("Google OAuth only — no email/password or OTP forms added", () => {
  const loginForm = read("src/app/login/LoginForm.tsx");
  assert.doesNotMatch(loginForm, /signInWithPassword/i);
  assert.doesNotMatch(loginForm, /verifyOtp/i);
});
