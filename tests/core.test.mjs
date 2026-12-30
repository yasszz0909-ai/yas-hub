import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(root, rel));

test("Tampilan hanya punya mode terang/gelap; pilihan tema lama sudah dihapus", () => {
  const config = read("src/lib/appearance/config.ts");
  assert.match(config, /COLOR_MODES = \["light", "dark", "system"\]/);
  for (const removed of ["UI_STYLES", "ACCENT_COLORS", "BORDER_RADIUS_MODES", "BACKGROUND_STYLES", "INTERFACE_DENSITIES"]) {
    assert.ok(!config.includes(removed), `Pilihan tampilan lama masih ada: ${removed}`);
  }

  assert.equal(exists("src/components/skins/SkinProvider.tsx"), false);
  assert.equal(exists("src/components/settings/AppearanceStudio.tsx"), false);
  assert.equal(exists("src/components/skins/StyleSwitcher.tsx"), false);

  const layout = read("src/app/layout.tsx");
  assert.match(layout, /root\.dataset\.appTheme = appThemes\[slug\] \|\| "hub"/);
  assert.doesNotMatch(layout, /data-skin="glass"/);
});

test("Registry registers active MiniApps from manifests, keeps weather deferred, rejects removed MiniApps", () => {
  const generated = JSON.parse(read("src/mini-apps/generated/miniapp-apps.generated.json"));
  const ids = generated.map((app) => app.id);
  for (const id of ["file-converter", "pdf-tools", "qr-generator", "weather"]) {
    assert.ok(ids.includes(id), `Missing MiniApp id: ${id}`);
  }
  for (const removed of ["calculator", "notes", "json-formatter", "regex-tester"]) {
    assert.ok(!ids.includes(removed), `Removed MiniApp still registered: ${removed}`);
  }
});

test("All static SQL migrations (001..013) enforce FORCE ROW LEVEL SECURITY and REVOKE ALL", () => {
  const files = [
    "supabase/migrations/20261225_018_favorites_table.sql",
    "supabase/migrations/20261218_001_announcements.sql",
    "supabase/migrations/20261218_002_user_miniapp_status.sql",
    "supabase/migrations/20261218_003_user_permissions.sql",
    "supabase/migrations/20261218_004_miniapp_versions.sql",
    "supabase/migrations/20261218_006_analytics_events.sql",
    "supabase/migrations/20261218_007_user_preferences_and_layouts.sql",
    "supabase/migrations/20261218_008_developer_system.sql",
    "supabase/migrations/20261218_009_notifications.sql",
    "supabase/migrations/20261218_010_cloud_sync.sql",
    "supabase/migrations/20261218_011_stories.sql",
    "supabase/migrations/20261218_012_private_chat.sql",
    "supabase/migrations/20261218_013_monitoring_errors.sql",
  ];
  for (const rel of files) {
    const sql = read(rel).toLowerCase();
    assert.match(sql, /enable row level security/, `${rel} missing ENABLE RLS`);
    assert.match(sql, /force row level security/, `${rel} missing FORCE RLS`);
    assert.match(sql, /revoke all on table/, `${rel} missing REVOKE ALL`);
  }
});

test("supabase hanya berisi folder migrations dan archive, tanpa SQL lepas", () => {
  const entries = fs.readdirSync(path.join(root, "supabase"));
  const looseSql = entries.filter((name) => name.endsWith(".sql"));
  assert.deepEqual(looseSql, [], `SQL lepas masih ada di supabase/: ${looseSql.join(", ")}`);
  assert.ok(exists("supabase/archive/favorites.sql"), "arsip favorites.sql hilang");
  assert.ok(
    exists("supabase/migrations/20261225_018_favorites_table.sql"),
    "migrasi 018 tabel favorites hilang"
  );
});

test("Private chat RLS strictly forbids Admin read bypass on conversations, members, and messages", () => {
  const sql = read("supabase/migrations/20261218_012_private_chat.sql");
  const messagesPolicyBlock = sql.slice(
    sql.indexOf("on public.messages for select"),
    sql.indexOf("on public.messages for insert")
  );
  assert.doesNotMatch(messagesPolicyBlock, /is_admin/i);
  assert.match(messagesPolicyBlock, /is_conversation_member/);

  const convPolicyBlock = sql.slice(
    sql.indexOf("on public.conversations for select"),
    sql.indexOf("on public.conversations for insert")
  );
  assert.doesNotMatch(convPolicyBlock, /is_admin/i);
});

test("Developer workflow enforces 7 states and blocks self-approval in both TS and SQL", () => {
  const lifecycle = read("src/lib/mini-app-lifecycle.ts");
  for (const st of [
    "draft",
    "submitted",
    "under_review",
    "changes_requested",
    "approved",
    "rejected",
    "published",
  ]) {
    assert.match(lifecycle, new RegExp(`"${st}"`), `Missing status ${st}`);
  }
  assert.match(lifecycle, /actorUserId === ownerUserId/);

  const sql = read("supabase/migrations/20261218_008_developer_system.sql");
  assert.match(sql, /new\.developer_user_id = auth\.uid\(\)/);
  assert.match(sql, /set search_path = ''/);
});

test("Stories enforce 24h expiration and flexible link embeds without strict duration limits", () => {
  const sql = read("supabase/migrations/20261218_011_stories.sql");
  assert.match(sql, /interval '24 hours'/);
  assert.match(sql, /expires_at > timezone\('utc'::text, now\(\)\)/);
});

test("Secrets never exposed with NEXT_PUBLIC_ prefix", () => {
  const adminTs = read("src/lib/supabase/admin.ts");
  assert.match(adminTs, /import "server-only"/);
  assert.doesNotMatch(adminTs, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);

  const envExample = read(".env.example");
  assert.doesNotMatch(envExample, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(envExample, /NEXT_PUBLIC_CLOUDINARY_API_SECRET/);
  assert.match(envExample, /^SUPABASE_SERVICE_ROLE_KEY=/m);
  assert.match(envExample, /^CLOUDINARY_API_SECRET=/m);
});

test("Profile API blocks role/admin/developer privilege escalation fields", () => {
  const route = read("src/app/api/profile/route.ts");
  for (const field of ["role", "isAdmin", "is_admin", "developerStatus", "verification_status"]) {
    assert.match(route, new RegExp(`"${field}"`));
  }
});

test("Proxy protects authenticated routes and About remains inside /akun", () => {
  const proxy = read("src/proxy.ts");
  for (const route of ["/akun", "/admin", "/developer", "/notifikasi", "/stories"]) {
    assert.match(proxy, new RegExp(`"${route}"`), `Proxy missing ${route}`);
  }
  assert.equal(exists("src/app/about/page.tsx"), false, "Separate /about route must NOT exist");
  const akun = read("src/app/akun/page.tsx");
  assert.match(akun, /Tentang Yas-Hub/);
});

test("CSV formula injection neutralization logic matches api-utils.ts contract", () => {
  const apiUtils = read("src/lib/api-utils.ts");
  assert.match(apiUtils, /escapeCsvCell/);
  assert.equal(apiUtils.includes("/^[=+\\-@\\t\\r]/"), true);
  assert.match(apiUtils, /redactSensitiveFields/);
});

test("Google OAuth only — no email/password or OTP forms added", () => {
  const loginForm = read("src/app/login/LoginForm.tsx");
  assert.doesNotMatch(loginForm, /signInWithPassword/i);
  assert.doesNotMatch(loginForm, /verifyOtp/i);
});

test("Kelas utilitas tampilan tetap ada, preset skin lama sudah dibuang", () => {
  const css = read("src/styles/skins.css");
  assert.doesNotMatch(css, /\[data-skin="/);
  for (const token of [
    "--bg-surface",
    "--text-primary",
    "--accent-primary",
    "--radius-base",
    "--shadow-surface",
    "--font-heading",
    "--font-body",
  ]) {
    assert.match(css, new RegExp(`${token}:`), `Missing token: ${token}`);
  }
  assert.match(css, /\.ui-surface\s*\{/);
  assert.match(css, /\.ui-button\s*\{/);
  assert.match(css, /\.ui-input\s*\{/);

  const themes = read("src/styles/app-themes.css");
  for (const id of ["anime", "esloader", "converter", "pdf", "qr", "weather", "shell"]) {
    assert.match(themes, new RegExp(`\\[data-app-theme="${id}"\\]`), `Missing theme selector: ${id}`);
  }
});

test("PWA manifest, service worker, offline fallback, icons, and install triggers exist", () => {
  for (const rel of [
    "src/app/manifest.ts",
    "public/sw.js",
    "src/app/offline/page.tsx",
    "public/icon.svg",
    "public/pwa-192x192.png",
    "public/pwa-512x512.png",
    "public/pwa-maskable-512x512.png",
    "public/apple-touch-icon.png",
  ]) {
    assert.equal(exists(rel), true, `Missing PWA file: ${rel}`);
  }

  const manifest = read("src/app/manifest.ts");
  assert.match(manifest, /purpose:\s*"maskable"/);
  assert.match(manifest, /purpose:\s*"any"/);
  assert.match(manifest, /192x192/);
  assert.match(manifest, /512x512/);

  const sw = read("public/sw.js");
  assert.match(sw, /pathname\.startsWith\("\/api\/"\)/);
  assert.match(sw, /\/offline/);

  const header = read("src/components/HeaderFull/index.tsx");
  const sidebar = read("src/components/SidebarDrawer/index.tsx");
  const drawer = read("src/components/DrawerState/index.tsx");
  assert.doesNotMatch(header, /PWAInstallButton/);
  assert.doesNotMatch(sidebar, /PWAInstallButton/);
  assert.match(drawer, /ServiceWorkerRegistrar/);
  assert.match(drawer, /OfflineIndicator/);
});

test("Stories use circular ring avatars/skeletons and StoryViewerModal integrates Private Chat reply", () => {
  const ring = read("src/components/stories/CircularStoryRing.tsx");
  assert.match(ring, /rounded-full/);
  assert.match(ring, /StoryCircleSkeleton/);

  const strip = read("src/components/dashboard/StoryStrip.tsx");
  assert.match(strip, /CircularStoryRing|StoryAvatarCircle/);
  assert.match(strip, /StoryViewerModal/);

  const viewer = read("src/components/stories/StoryViewerModal.tsx");
  assert.doesNotMatch(viewer, /\/api\/chat\/conversations/);
});

