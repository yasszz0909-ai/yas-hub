#!/usr/bin/env node
/**
 * Automatic MiniApp discovery, validation, and registry generation.
 *
 * Scans `src/mini-apps/<folder>/manifest.json`, validates every manifest,
 * resolves the wrapper entry point, and writes deterministic generated files:
 *   - src/mini-apps/generated/miniapp-apps.generated.json
 *   - src/mini-apps/generated/entry-points.generated.tsx
 *   - src/mini-apps/generated/validation-report.generated.json
 *
 * Invalid manifests are excluded from the generated registry and recorded in
 * the validation report. No runtime filesystem scanning is used in the browser.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MINI_APPS_DIR = path.join(ROOT, "src", "mini-apps");
const GENERATED_DIR = path.join(MINI_APPS_DIR, "generated");
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ENTRY_POINT_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEMVER_REGEX = /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?(?:\+[a-zA-Z0-9.-]+)?$/;
const KEBAB_ENTRY_REGEX = /^[a-zA-Z0-9-]+$/;
const SUPPORT_DIRS = new Set(["shell", "generated", "node_modules"]);
const ALLOWED_CATEGORIES = [
  "Productivity",
  "Utilities",
  "Developer Tools",
  "Education",
  "Finance",
  "Entertainment",
  "Media",
  "Games",
  "Informasi",
];
const ALLOWED_IMPLEMENTATION = ["implemented", "planned"];
const ALLOWED_AVAILABILITY = [
  "active",
  "hidden",
  "maintenance",
  "coming-soon",
  "disabled",
  "deprecated",
];
const ALLOWED_PERMISSIONS = [
  "storage:local",
  "storage:cloud",
  "file:read",
  "file:write",
  "notifications",
  "camera",
];
const ALLOWED_SOURCE_TYPES = ["in-house", "open-source"];

function isNonEmptyString(value, max = 2000) {
  return typeof value === "string" && value.trim() !== "" && value.trim().length <= max;
}

function isValidIsoDate(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function parseSemver(version) {
  const m = String(version).trim().replace(/^v/, "").match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return String(a).localeCompare(String(b));
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  return pa.patch - pb.patch;
}

function validateManifest(manifest, folder) {
  const errors = [];
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    return ["Manifest harus berupa objek JSON."];
  }
  if (manifest.manifestVersion !== 1) {
    errors.push("manifestVersion harus 1.");
  }
  if (!isNonEmptyString(manifest.id, 64) || !SLUG_REGEX.test(manifest.id)) {
    errors.push("id wajib diisi dengan format kebab-case (maks 64 karakter).");
  }
  if (!isNonEmptyString(manifest.slug, 64) || !SLUG_REGEX.test(manifest.slug)) {
    errors.push("slug wajib diisi dengan format kebab-case (maks 64 karakter).");
  }
  if (typeof manifest.slug === "string" && manifest.slug !== folder) {
    errors.push(`slug "${manifest.slug}" harus sama dengan nama folder "${folder}".`);
  }
  if (isNonEmptyString(manifest.id) && isNonEmptyString(manifest.slug) && manifest.id !== manifest.slug) {
    errors.push("id dan slug harus sama untuk identitas tunggal MiniApp.");
  }
  if (!isNonEmptyString(manifest.name, 120)) {
    errors.push("name wajib diisi (maks 120 karakter).");
  }
  if (!isNonEmptyString(manifest.description, 1000)) {
    errors.push("description wajib diisi (maks 1000 karakter).");
  }
  if (!ALLOWED_CATEGORIES.includes(manifest.category)) {
    errors.push(`category tidak valid. Harus salah satu: ${ALLOWED_CATEGORIES.join(", ")}.`);
  }
  if (!ALLOWED_IMPLEMENTATION.includes(manifest.implementationStatus)) {
    errors.push(`implementationStatus tidak valid. Harus salah satu: ${ALLOWED_IMPLEMENTATION.join(", ")}.`);
  }
  if (!ALLOWED_AVAILABILITY.includes(manifest.defaultAvailabilityStatus)) {
    errors.push(
      `defaultAvailabilityStatus tidak valid. Harus salah satu: ${ALLOWED_AVAILABILITY.join(", ")}.`
    );
  }
  if (!isNonEmptyString(manifest.version) || !SEMVER_REGEX.test(manifest.version.trim())) {
    errors.push("version wajib format semver (contoh 1.0.0).");
  }
  if (!isNonEmptyString(manifest.icon, 32)) {
    errors.push("icon wajib diisi (maks 32 karakter).");
  }
  if (typeof manifest.authRequired !== "boolean") {
    errors.push("authRequired harus boolean.");
  }
  if (manifest.tags !== undefined && (!Array.isArray(manifest.tags) || manifest.tags.some((t) => !isNonEmptyString(t, 40)))) {
    errors.push("tags harus array string yang valid.");
  }
  if (manifest.permissions !== undefined) {
    if (!Array.isArray(manifest.permissions)) {
      errors.push("permissions harus array string.");
    } else {
      for (const p of manifest.permissions) {
        if (!ALLOWED_PERMISSIONS.includes(p)) {
          errors.push(`permission tidak dikenal: ${String(p)}.`);
        }
      }
    }
  }
  if (manifest.sourceAttribution !== undefined) {
    const sa = manifest.sourceAttribution;
    if (!sa || typeof sa !== "object" || !ALLOWED_SOURCE_TYPES.includes(sa.type)) {
      errors.push("sourceAttribution.type harus in-house atau open-source.");
    }
  }
  if (manifest.author !== undefined && !isNonEmptyString(manifest.author, 120)) {
    errors.push("author maksimal 120 karakter.");
  }
  if (!isValidIsoDate(manifest.createdAt)) {
    errors.push("createdAt harus tanggal ISO yang valid.");
  }
  if (!isValidIsoDate(manifest.updatedAt)) {
    errors.push("updatedAt harus tanggal ISO yang valid.");
  }
  if (Array.isArray(manifest.changelog)) {
    for (const [i, entry] of manifest.changelog.entries()) {
      if (!entry || !isNonEmptyString(entry.version) || !SEMVER_REGEX.test(entry.version)) {
        errors.push(`changelog[${i}].version tidak valid.`);
      }
      if (!isValidIsoDate(entry.date)) {
        errors.push(`changelog[${i}].date tidak valid.`);
      }
      if (!isNonEmptyString(entry.summary, 500) || !Array.isArray(entry.changes)) {
        errors.push(`changelog[${i}] harus punya summary dan changes.`);
      }
    }
  }
  if (manifest.compatibility !== undefined) {
    const c = manifest.compatibility;
    if (!c || typeof c !== "object" || !isNonEmptyString(c.minPlatformVersion) || !SEMVER_REGEX.test(c.minPlatformVersion)) {
      errors.push("compatibility.minPlatformVersion harus semver.");
    }
  }

  if (manifest.implementationStatus === "implemented") {
    if (!isNonEmptyString(manifest.entryPoint, 120) || !ENTRY_POINT_REGEX.test(manifest.entryPoint)) {
      errors.push("entryPoint wajib diisi (kebab-case) untuk MiniApp implemented.");
    }
    const wrapperRel = typeof manifest.wrapper === "string" && manifest.wrapper.trim() !== ""
      ? manifest.wrapper.trim()
      : "./MiniAppWrapper";
    if (!KEBAB_ENTRY_REGEX.test(wrapperRel.replace(/^\.\//, ""))) {
      errors.push("wrapper harus path relatif yang valid di dalam folder MiniApp.");
    } else {
      const base = path.join(MINI_APPS_DIR, folder, wrapperRel);
      const candidates = [base, `${base}.tsx`, `${base}.ts`, `${base}.jsx`, `${base}.js`, path.join(base, "index.tsx")];
      const resolved = candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
      if (!resolved) {
        errors.push(`Entry point tidak dapat di-resolve: file wrapper "${wrapperRel}" tidak ditemukan.`);
      }
    }
  } else if (manifest.implementationStatus === "planned") {
    if (manifest.entryPoint !== undefined && manifest.entryPoint !== null && String(manifest.entryPoint).trim() !== "") {
      errors.push("entryPoint harus kosong untuk MiniApp planned.");
    }
  }

  return errors;
}

function discover() {
  if (!fs.existsSync(MINI_APPS_DIR)) {
    throw new Error(`Folder MiniApp tidak ditemukan: ${MINI_APPS_DIR}`);
  }
  const folders = fs
    .readdirSync(MINI_APPS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !SUPPORT_DIRS.has(d.name))
    .map((d) => d.name)
    .sort();

  const candidates = [];
  const errors = [];

  for (const folder of folders) {
    const dir = path.join(MINI_APPS_DIR, folder);
    const manifestPath = path.join(dir, "manifest.json");
    if (!fs.existsSync(manifestPath)) {
      // A folder that looks like a MiniApp (has index/wrapper) but has no manifest must fail validation.
      if (fs.existsSync(path.join(dir, "MiniAppWrapper.tsx")) || fs.existsSync(path.join(dir, "index.tsx"))) {
        errors.push({ folder, slug: null, errors: ["Manifest tidak tersedia (manifest.json tidak ditemukan)."] });
      }
      continue;
    }
    let manifest;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } catch (parseError) {
      errors.push({
        folder,
        slug: null,
        errors: [`Manifest bukan JSON yang valid: ${parseError instanceof Error ? parseError.message : "unknown"}`],
      });
      continue;
    }
    const manifestErrors = validateManifest(manifest, folder);
    candidates.push({ folder, manifest, manifestErrors });
  }

  // Cross-manifest validation: unique slug/id/entryPoint, dependencies, conflicts.
  const seenSlugs = new Map();
  const seenIds = new Map();
  const seenEntryPoints = new Map();
  for (const c of candidates) {
    const m = c.manifest;
    if (!m || typeof m !== "object") continue;
    const slug = typeof m.slug === "string" ? m.slug : "";
    const id = typeof m.id === "string" ? m.id : "";
    if (slug) {
      if (seenSlugs.has(slug)) {
        c.manifestErrors.push(`Duplikasi slug "${slug}" dengan folder "${seenSlugs.get(slug)}".`);
      } else {
        seenSlugs.set(slug, c.folder);
      }
    }
    if (id) {
      if (seenIds.has(id)) {
        c.manifestErrors.push(`Duplikasi id "${id}" dengan folder "${seenIds.get(id)}".`);
      } else {
        seenIds.set(id, c.folder);
      }
    }
    if (typeof m.entryPoint === "string" && m.entryPoint.trim() !== "") {
      if (seenEntryPoints.has(m.entryPoint)) {
        c.manifestErrors.push(`Duplikasi entryPoint "${m.entryPoint}" dengan folder "${seenEntryPoints.get(m.entryPoint)}".`);
      } else {
        seenEntryPoints.set(m.entryPoint, c.folder);
      }
    }
    if (m.dependencies !== undefined) {
      if (!Array.isArray(m.dependencies)) {
        c.manifestErrors.push("dependencies harus array.");
      } else {
        for (const dep of m.dependencies) {
          if (!dep || typeof dep.id !== "string" || dep.id.trim() === "") {
            c.manifestErrors.push("Setiap dependency wajib punya id.");
            continue;
          }
          if (dep.id === id) {
            c.manifestErrors.push(`Dependensi melingkar: "${id}" bergantung pada dirinya sendiri.`);
          }
          if (Array.isArray(dep.conflictsWith) && dep.conflictsWith.includes(id)) {
            c.manifestErrors.push(`MiniApp "${id}" memiliki konflik dengan dirinya sendiri.`);
          }
        }
      }
    }
    if (m.compatibility && typeof m.compatibility.minPlatformVersion === "string") {
      const platform = "1.0.0"; // YasHub platform baseline
      if (compareSemver(m.compatibility.minPlatformVersion, platform) > 0) {
        c.manifestErrors.push(
          `compatibility.minPlatformVersion ${m.compatibility.minPlatformVersion} lebih tinggi dari baseline platform ${platform}.`
        );
      }
    }
  }
  // Dependency resolution against valid candidates.
  const byId = new Map(candidates.filter((c) => c.manifestErrors.length === 0).map((c) => [c.manifest.id, c.manifest]));
  for (const c of candidates) {
    const deps = Array.isArray(c.manifest?.dependencies) ? c.manifest.dependencies : [];
    for (const dep of deps) {
      const target = byId.get(dep?.id);
      if (!target) {
        if (!dep?.optional) {
          c.manifestErrors.push(`Dependensi "${String(dep?.id)}" tidak ditemukan atau tidak valid.`);
        }
        continue;
      }
      if (dep.minVersion && compareSemver(target.version, dep.minVersion) < 0) {
        c.manifestErrors.push(
          `Dependensi "${dep.id}" memerlukan versi >= ${dep.minVersion} (tersedia ${target.version}).`
        );
      }
      for (const conflictId of dep.conflictsWith ?? []) {
        if (byId.has(conflictId)) {
          c.manifestErrors.push(`Konflik terdaftar dengan MiniApp "${conflictId}".`);
        }
      }
    }
  }

  const valid = [];
  for (const c of candidates) {
    if (c.manifestErrors.length > 0) {
      errors.push({ folder: c.folder, slug: c.manifest?.slug ?? null, errors: c.manifestErrors });
    } else {
      valid.push({ folder: c.folder, manifest: c.manifest });
    }
  }
  valid.sort((a, b) => a.manifest.slug.localeCompare(b.manifest.slug));
  errors.sort((a, b) => a.folder.localeCompare(b.folder));
  return { valid, errors };
}

const { valid, errors } = discover();

fs.mkdirSync(GENERATED_DIR, { recursive: true });

const apps = valid.map(({ folder, manifest }) => ({
  ...manifest,
  sourceFolder: folder,
  defaultAvailabilityStatus: manifest.defaultAvailabilityStatus,
}));

fs.writeFileSync(
  path.join(GENERATED_DIR, "miniapp-apps.generated.json"),
  JSON.stringify(apps, null, 2) + "\n"
);

fs.writeFileSync(
  path.join(GENERATED_DIR, "validation-report.generated.json"),
  JSON.stringify(
    {
      totalCandidates: valid.length + errors.length,
      valid: apps.map((a) => a.slug),
      errors,
    },
    null,
    2
  ) + "\n"
);

const entryLines = [
  "// AUTO-GENERATED by scripts/generate-miniapp-registry.mjs. Do not edit by hand.",
  "// Modul ini sengaja TIDAK memakai \"use client\": halaman server (app/apps/[slug])",
  "// membaca generatedEntryPoints untuk validasi entryPoint. Kalau modul ini client,",
  "// Next.js mengganti ekspornya dengan client reference sehingga objeknya kosong",
  "// dan seluruh build gagal. Tiap mini-app tetap komponen client sendiri.",
  "",
  'import dynamic from "next/dynamic";',
  'import type { ComponentType } from "react";',
  "",
  "function MiniAppLoading() {",
  "  return (",
  '    <div className="flex min-h-[40vh] items-center justify-center text-sm text-white/60">',
  "      Memuat mini-app...",
  "    </div>",
  "  );",
  "}",
  "",
];
for (const { folder, manifest } of valid) {
  if (manifest.implementationStatus !== "implemented") continue;
  const wrapperRel = manifest.wrapper ?? "./MiniAppWrapper";
  const importPath = `../${folder}/${wrapperRel.replace(/^\.\//, "").replace(/\.tsx?$/, "")}`;
  const ident = `MiniApp_${folder.replace(/[^a-zA-Z0-9]/g, "_")}`;
  entryLines.push(
    `const ${ident} = dynamic(() => import("${importPath}"), { loading: () => <MiniAppLoading /> });`
  );
}
entryLines.push("");
entryLines.push("export const generatedEntryPoints: Readonly<Record<string, ComponentType>> = Object.freeze({");
for (const { folder, manifest } of valid) {
  if (manifest.implementationStatus !== "implemented") continue;
  const ident = `MiniApp_${folder.replace(/[^a-zA-Z0-9]/g, "_")}`;
  entryLines.push(`  ${JSON.stringify(manifest.entryPoint)}: ${ident},`);
}
entryLines.push("});");
entryLines.push("");
fs.writeFileSync(path.join(GENERATED_DIR, "entry-points.generated.tsx"), entryLines.join("\n"));

if (errors.length === 0) {
  console.log(
    `[registry] Discovered ${valid.length} manifest(s), successfully generated ${valid.length} valid app(s). All valid.`
  );
} else {
  console.warn(
    `[registry] Discovered ${valid.length + errors.length} manifest(s), generated ${valid.length} valid app(s), ${errors.length} invalid.`
  );
  for (const e of errors) {
    console.error(`[registry] INVALID ${e.folder}: ${e.errors.join(" ")}`);
  }
}
// Invalid manifests are skipped; the build continues with valid apps only.
process.exit(0);
