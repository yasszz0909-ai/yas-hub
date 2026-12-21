import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  planRegistrySync,
  buildInsertPayload,
  buildUpdatePayload,
  buildRegistryHealth,
  getInitialAvailabilityStatus,
} from "../src/mini-apps/registry-sync.ts";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(root, rel));

const codeApp = (over = {}) => ({
  id: "demo-app",
  slug: "demo-app",
  name: "Demo App",
  description: "Aplikasi demo",
  category: "Utilities",
  implementationStatus: "implemented",
  availabilityStatus: "active",
  version: "1.0.0",
  icon: "🧪",
  authRequired: false,
  entryPoint: "demo-app",
  tags: ["demo"],
  permissions: [],
  author: "Yas-Hub Team",
  createdAt: "2026-12-19T00:00:00Z",
  updatedAt: "2026-12-19T00:00:00Z",
  ...over,
});

test("Auto discovery: every MiniApp folder manifest is discovered and generates a valid registry", () => {
  const generatedPath = "src/mini-apps/generated/miniapp-apps.generated.json";
  assert.equal(exists(generatedPath), true, "generated registry must exist (run npm run registry:generate)");
  const generated = JSON.parse(read(generatedPath));
  const slugs = generated.map((a) => a.slug).sort();
  assert.deepEqual(slugs, ["anime-hub", "file-converter", "pdf-tools", "qr-generator", "weather"]);

  // Every implemented app has a discovered manifest, a wrapper file and a generated entry point.
  const entryPoints = read("src/mini-apps/generated/entry-points.generated.tsx");
  for (const app of generated) {
    assert.equal(exists(`src/mini-apps/${app.sourceFolder}/manifest.json`), true);
    if (app.implementationStatus === "implemented") {
      assert.equal(exists(`src/mini-apps/${app.sourceFolder}/MiniAppWrapper.tsx`), true);
      assert.match(entryPoints, new RegExp(`"${app.entryPoint}":`));
    }
  }

  const report = JSON.parse(read("src/mini-apps/generated/validation-report.generated.json"));
  assert.deepEqual(report.errors, []);
  assert.equal(report.totalCandidates, generated.length);

  // Registry and entry points consume generated output, not runtime fs scanning or manual arrays.
  assert.match(read("src/mini-apps/registry.ts"), /miniapp-apps\.generated\.json/);
  assert.match(read("src/mini-apps/entry-points.tsx"), /entry-points\.generated/);
  assert.doesNotMatch(read("src/mini-apps/registry.ts"), /id:\s*"file-converter"/);
  assert.doesNotMatch(read("src/mini-apps/entry-points.tsx"), /from "\.\/anime-hub\/MiniAppWrapper"/);
});

test("Manifest validation: generator rejects invalid manifests with clear errors", () => {
  const script = read("scripts/generate-miniapp-registry.mjs");
  for (const field of [
    "manifestVersion",
    "slug",
    "name",
    "description",
    "category",
    "version",
    "entryPoint",
    "Duplikasi slug",
    "Duplikasi entryPoint",
    "Entry point tidak dapat di-resolve",
    "wrapper",
    "compatibility",
  ]) {
    assert.match(script, new RegExp(field), `generator validation missing: ${field}`);
  }
  // Invalid manifests are excluded from generated apps and recorded in the report.
  assert.match(script, /errors\.push\(\{ folder/);
  assert.match(script, /validation-report\.generated\.json/);
});

test("Registry runtime rejects planned apps with entry points and duplicate slugs/slugs", () => {
  const registry = read("src/mini-apps/registry.ts");
  assert.match(registry, /Duplikasi slug MiniApp/);
  assert.match(registry, /Duplikasi id MiniApp/);
  assert.match(registry, /ditolak|ditandai planned tetapi entryPoint terisi/);
});

test("Sync plan: new apps are inserted with initial disabled/coming-soon status (never auto-published)", () => {
  const inserted = buildInsertPayload(codeApp());
  assert.equal(inserted.availability_status, "disabled");
  assert.equal(getInitialAvailabilityStatus({ implementationStatus: "planned" }), "coming-soon");
  assert.equal(getInitialAvailabilityStatus({ implementationStatus: "implemented" }), "disabled");

  const plan = planRegistrySync([codeApp()], []);
  assert.equal(plan.inserts.length, 1);
  assert.equal(plan.inserts[0].availability_status, "disabled");
  assert.equal(plan.updates.length, 0);
});

test("Sync plan preserves admin availability status on updates", () => {
  const app = codeApp({ version: "2.0.0", name: "Demo App Baru" });
  const row = {
    id: "demo-app",
    slug: "demo-app",
    name: "Demo App",
    description: "Aplikasi demo",
    category: "Utilities",
    implementation_status: "implemented",
    availability_status: "maintenance",
    version: "1.0.0",
    icon: "🧪",
    auth_required: false,
    entry_point: "demo-app",
    tags: ["demo"],
    permissions: [],
    author: "Yas-Hub Team",
  };
  const update = buildUpdatePayload(app, row);
  assert.equal("availability_status" in update.payload, false);
  assert.equal(update.payload.version, "2.0.0");
  assert.equal(update.payload.name, "Demo App Baru");
  assert.ok(update.changedFields.includes("version"));
  assert.ok(!update.changedFields.includes("availability_status"));

  const plan = planRegistrySync([app], [row]);
  assert.equal(plan.updates.length, 1);
  assert.equal("availability_status" in plan.updates[0].payload, false);

  // Sync logic also never sets availability_status on update in the server route.
  const route = read("src/app/api/admin/mini-apps/sync/route.ts");
  assert.match(route, /delete \(update\.payload as Record<string, unknown>\)\.availability_status/);
});

test("Sync plan is idempotent and supports safe retry", () => {
  const app = codeApp();
  const row = {
    id: "demo-app",
    slug: "demo-app",
    name: "Demo App",
    description: "Aplikasi demo",
    category: "Utilities",
    implementation_status: "implemented",
    availability_status: "active",
    version: "1.0.0",
    icon: "🧪",
    auth_required: false,
    entry_point: "demo-app",
    tags: ["demo"],
    permissions: [],
    author: "Yas-Hub Team",
  };
  const first = planRegistrySync([app], [row]);
  assert.equal(first.inserts.length, 0);
  assert.equal(first.updates.length, 0);
  assert.deepEqual(first.unchanged, ["demo-app"]);

  // Retrying the same plan against the same rows produces the same empty result.
  const retry = planRegistrySync([app], [row]);
  assert.deepEqual(retry.updates, []);
  assert.deepEqual(retry.inserts, []);
});

test("Sync plan: duplicate slugs in code are reported and skipped; missing apps are reported, not deleted", () => {
  const dup = planRegistrySync([codeApp(), codeApp()], []);
  assert.deepEqual(dup.duplicateSlugsInCode, ["demo-app"]);
  assert.equal(dup.inserts.length, 0);

  const row = {
    id: "old-app",
    slug: "old-app",
    name: "Old",
    description: "Old",
    category: "Utilities",
    implementation_status: "implemented",
    availability_status: "active",
    version: "1.0.0",
    icon: "📦",
    auth_required: false,
    entry_point: "old-app",
    tags: [],
    permissions: [],
    author: "Yas-Hub Team",
  };
  const plan = planRegistrySync([codeApp()], [row]);
  assert.equal(plan.missingFromCode.length, 1);
  assert.equal(plan.missingFromCode[0].slug, "old-app");
  // Missing app is not included in updates or deletes; plan only inserts the code app.
  assert.equal(plan.inserts.length, 1);
  assert.equal(plan.updates.length, 0);
});

test("Registry health reports version mismatch, validation errors, and broken entry points", () => {
  const app = codeApp();
  const row = {
    id: "demo-app",
    slug: "demo-app",
    name: "Demo App",
    description: "Aplikasi demo",
    category: "Utilities",
    implementation_status: "implemented",
    availability_status: "active",
    version: "0.9.0",
    icon: "🧪",
    auth_required: false,
    entry_point: "demo-app",
    tags: ["demo"],
    permissions: [],
    author: "Yas-Hub Team",
  };
  const validationErrors = [
    { folder: "broken", slug: "broken", errors: ["Entry point tidak dapat di-resolve: file wrapper tidak ditemukan."] },
  ];
  const health = buildRegistryHealth([app], [row], validationErrors);
  assert.equal(health.synced, false);
  assert.equal(health.versionMismatch.length, 1);
  assert.equal(health.validationErrors.length, 1);
  assert.equal(health.brokenEntryPoints.length, 1);
});

test("Sync API requires server-side admin authorization and uses server-only writes", () => {
  const route = read("src/app/api/admin/mini-apps/sync/route.ts");
  assert.match(route, /checkAdminStatus\(\)/);
  assert.match(route, /status: 401/);
  assert.match(route, /createAdminClient|createClient/);
  assert.match(route, /recordAdminAuditLog/);
  assert.match(route, /clearMiniAppsCache/);
  assert.match(read("src/lib/supabase/admin.ts"), /import "server-only"/);

  const page = read("src/app/admin/mini-apps/page.tsx");
  assert.match(page, /\/api\/admin\/mini-apps\/sync/);
  assert.match(page, /Sinkronkan Registry/);
  assert.match(page, /Missing from code/);
});

test("AnimeHub is part of the automatic registry with validated manifest and admin status untouched", () => {
  const generated = JSON.parse(read("src/mini-apps/generated/miniapp-apps.generated.json"));
  const app = generated.find((a) => a.slug === "anime-hub");
  assert.ok(app);
  assert.equal(app.entryPoint, "anime-hub");
  const manifest = JSON.parse(read("src/mini-apps/anime-hub/manifest.json"));
  assert.equal(manifest.slug, "anime-hub");
  assert.equal(manifest.defaultAvailabilityStatus, "active");
  const report = JSON.parse(read("src/mini-apps/generated/validation-report.generated.json"));
  assert.ok(report.valid.includes("anime-hub"));
});
