import type {
  MiniApp,
  ImplementationStatus,
  AvailabilityStatus,
  MiniAppCategory,
} from "./types";
import {
  MINIAPP_CATEGORIES,
  IMPLEMENTATION_STATUSES,
  AVAILABILITY_STATUSES,
  MINIAPP_VERSION_REGEX,
} from "./constants";
import { analyzeDependencyGraph } from "./dependencies";
import generatedApps from "./generated/miniapp-apps.generated.json";

export type {
  MiniApp,
  ImplementationStatus,
  AvailabilityStatus,
  MiniAppCategory,
};

/**
 * Canonical registry data is generated at build time from
 * `src/mini-apps/<folder>/manifest.json` by `scripts/generate-miniapp-registry.mjs`.
 * Do not add MiniApps manually here. Add a folder with a valid manifest instead.
 */
const miniAppsRaw: MiniApp[] = (generatedApps as unknown as MiniApp[]).map((app) => ({
  id: app.id,
  slug: app.slug,
  name: app.name,
  description: app.description,
  category: app.category,
  implementationStatus: app.implementationStatus,
  availabilityStatus: app.availabilityStatus ?? (app as unknown as { defaultAvailabilityStatus: AvailabilityStatus }).defaultAvailabilityStatus,
  version: app.version,
  icon: app.icon,
  authRequired: app.authRequired,
  entryPoint: app.entryPoint,
  tags: app.tags,
  permissions: app.permissions,
  dependencies: app.dependencies,
  changelog: app.changelog,
  sourceAttribution: app.sourceAttribution,
  author: app.author,
  createdAt: app.createdAt,
  updatedAt: app.updatedAt,
}));

function validateMiniApps(apps: MiniApp[]): void {
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenEntryPoints = new Set<string>();
  const errors: string[] = [];

  for (const app of apps) {
    if (seenIds.has(app.id)) {
      errors.push(`Duplikasi id MiniApp: "${app.id}". Setiap MiniApp harus memiliki id yang unik.`);
    }
    seenIds.add(app.id);

    if (!app.slug || typeof app.slug !== "string" || app.slug.trim() === "") {
      errors.push(`Slug MiniApp tidak valid untuk id "${app.id}". Slug tidak boleh kosong.`);
      continue;
    }
    if (seenSlugs.has(app.slug)) {
      errors.push(`Duplikasi slug MiniApp: "${app.slug}". Setiap MiniApp harus memiliki slug yang unik.`);
    }
    seenSlugs.add(app.slug);

    if (!MINIAPP_CATEGORIES.includes(app.category)) {
      errors.push(`Kategori MiniApp tidak valid untuk "${app.name}": "${app.category}".`);
    }

    if (!IMPLEMENTATION_STATUSES.includes(app.implementationStatus)) {
      errors.push(`Status implementasi tidak valid untuk "${app.name}": "${app.implementationStatus}".`);
    }

    if (!AVAILABILITY_STATUSES.includes(app.availabilityStatus)) {
      errors.push(`Status ketersediaan tidak valid untuk "${app.name}": "${app.availabilityStatus}".`);
    }

    if (!MINIAPP_VERSION_REGEX.test(app.version)) {
      errors.push(`Version tidak valid untuk "${app.name}": "${app.version}".`);
    }

    if (app.implementationStatus === "implemented" && (!app.entryPoint || app.entryPoint.trim() === "")) {
      errors.push(`MiniApp "${app.name}" (slug: ${app.slug}) ditandai implemented tetapi entryPoint kosong.`);
    }

    if (app.implementationStatus === "planned" && app.entryPoint && app.entryPoint.trim() !== "") {
      errors.push(`MiniApp "${app.name}" (slug: ${app.slug}) ditandai planned tetapi entryPoint terisi.`);
    }

    if (app.entryPoint && app.entryPoint.trim() !== "") {
      if (seenEntryPoints.has(app.entryPoint)) {
        errors.push(`Duplikasi entryPoint: "${app.entryPoint}" digunakan oleh MiniApp "${app.name}".`);
      }
      seenEntryPoints.add(app.entryPoint);
    }
  }

  const dependencyReport = analyzeDependencyGraph(apps);
  for (const issue of dependencyReport.issues) {
    errors.push(issue.message);
  }

  if (errors.length > 0) {
    throw new Error(`Validasi registry MiniApp gagal:\n- ${errors.join("\n- ")}`);
  }
}

validateMiniApps(miniAppsRaw);

export const miniApps: Readonly<MiniApp[]> = Object.freeze(miniAppsRaw);

export const miniAppCategories: readonly string[] = Object.freeze([
  "Semua",
  ...Array.from(
    new Set(
      miniApps
        .filter((app) => app.implementationStatus === "implemented" && app.availabilityStatus === "active")
        .map((app) => app.category)
    )
  ),
]);

export function getRoute(slug: string): string {
  return `/apps/${slug}`;
}

export function getEntryPoint(app: MiniApp): string | undefined {
  return app.entryPoint;
}

export const miniAppsBySlug: Readonly<Record<string, MiniApp>> = Object.freeze(
  Object.fromEntries(miniApps.map((app) => [app.slug, app]))
);

export const miniAppsById: Readonly<Record<string, MiniApp>> = Object.freeze(
  Object.fromEntries(miniApps.map((app) => [app.id, app]))
);

export function getMiniAppBySlug(slug: string): MiniApp | undefined {
  return miniAppsBySlug[slug];
}

export function getMiniAppById(id: string): MiniApp | undefined {
  return miniAppsById[id];
}

export function getImplementedMiniApps(): MiniApp[] {
  return miniApps.filter((app) => app.implementationStatus === "implemented");
}

export function getAvailableMiniApps(): MiniApp[] {
  return miniApps.filter(
    (app) => app.implementationStatus === "implemented" && app.availabilityStatus === "active"
  );
}

export function getVisibleMiniApps(): MiniApp[] {
  return miniApps.filter(
    (app) => app.availabilityStatus === "active" || app.availabilityStatus === "hidden"
  );
}

export function getMiniAppsByCategory(category: string): MiniApp[] {
  const implemented = getImplementedMiniApps();
  if (category === "Semua") return implemented;
  return implemented.filter((app) => app.category === category);
}

export function getAvailableMiniAppsByCategory(category: string): MiniApp[] {
  const available = getAvailableMiniApps();
  if (category === "Semua") return available;
  return available.filter((app) => app.category === category);
}

export function searchMiniApps(query: string): MiniApp[] {
  const implemented = getImplementedMiniApps();
  const q = query.toLowerCase().trim();
  if (!q) return implemented;
  return implemented.filter(
    (app) =>
      app.name.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.tags?.some((tag) => tag.toLowerCase().includes(q))
  );
}

export function searchAvailableMiniApps(query: string): MiniApp[] {
  const available = getAvailableMiniApps();
  const q = query.toLowerCase().trim();
  if (!q) return available;
  return available.filter(
    (app) =>
      app.name.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.tags?.some((tag) => tag.toLowerCase().includes(q))
  );
}

export function searchAvailableMiniAppsByCategory(category: string, query: string): MiniApp[] {
  const availableByCategory = getAvailableMiniAppsByCategory(category);
  const q = query.toLowerCase().trim();
  if (!q) return availableByCategory;
  return availableByCategory.filter(
    (app) =>
      app.name.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.tags?.some((tag) => tag.toLowerCase().includes(q))
  );
}
