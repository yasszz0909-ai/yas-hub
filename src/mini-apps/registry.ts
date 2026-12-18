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

export type {
  MiniApp,
  ImplementationStatus,
  AvailabilityStatus,
  MiniAppCategory,
};

const miniAppsRaw: MiniApp[] = [
  {
    id: "weather",
    slug: "weather",
    name: "Cuaca",
    description: "Informasi cuaca terkini untuk kota Anda.",
    category: "Informasi",
    implementationStatus: "planned",
    availabilityStatus: "coming-soon",
    version: "0.1.0",
    icon: "🌤️",
    authRequired: false,
    tags: ["cuaca", "informasi"],
    permissions: [],
    author: "Yas-Hub Team",
    createdAt: "2024-01-15T00:00:00Z",
    updatedAt: "2024-01-15T00:00:00Z",
  },
  {
    id: "file-converter",
    slug: "file-converter",
    name: "File Converter",
    description: "Konversi file gambar, teks, dan data secara lokal di browser.",
    category: "Utilities",
    implementationStatus: "implemented",
    availabilityStatus: "active",
    version: "1.0.0",
    icon: "🔄",
    authRequired: false,
    entryPoint: "file-converter",
    tags: ["konversi", "file", "gambar", "teks", "data"],
    permissions: [],
    author: "Yas-Hub Team",
    createdAt: "2024-01-10T00:00:00Z",
    updatedAt: "2024-01-20T00:00:00Z",
  },
];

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
      errors.push(`Kategori MiniApp tidak valid untuk "${app.name}": "${app.category}". Kategori harus salah satu dari: ${MINIAPP_CATEGORIES.join(", ")}.`);
    }

    if (!IMPLEMENTATION_STATUSES.includes(app.implementationStatus)) {
      errors.push(`Status implementasi tidak valid untuk "${app.name}": "${app.implementationStatus}". Harus salah satu dari: ${IMPLEMENTATION_STATUSES.join(", ")}.`);
    }

    if (!AVAILABILITY_STATUSES.includes(app.availabilityStatus)) {
      errors.push(`Status ketersediaan tidak valid untuk "${app.name}": "${app.availabilityStatus}". Harus salah satu dari: ${AVAILABILITY_STATUSES.join(", ")}.`);
    }

    if (!MINIAPP_VERSION_REGEX.test(app.version)) {
      errors.push(`Version tidak valid untuk "${app.name}": "${app.version}". Gunakan format semver (contoh: 1.0.0).`);
    }

    if (app.implementationStatus === "implemented" && (!app.entryPoint || app.entryPoint.trim() === "")) {
      errors.push(`MiniApp "${app.name}" (slug: ${app.slug}) ditandai implemented tetapi entryPoint kosong.`);
    }

    if (app.implementationStatus === "planned" && app.entryPoint && app.entryPoint.trim() !== "") {
      errors.push(`MiniApp "${app.name}" (slug: ${app.slug}) ditandai planned tetapi entryPoint terisi. entryPoint hanya untuk implemented.`);
    }

    if (app.entryPoint && app.entryPoint.trim() !== "") {
      if (seenEntryPoints.has(app.entryPoint)) {
        errors.push(`Duplikasi entryPoint: "${app.entryPoint}" digunakan oleh MiniApp "${app.name}" (slug: ${app.slug}). Setiap entryPoint harus unik.`);
      }
      seenEntryPoints.add(app.entryPoint);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Validasi registry MiniApp gagal:\n- ${errors.join("\n- ")}`);
  }
}

validateMiniApps(miniAppsRaw);

export const miniApps: Readonly<MiniApp[]> = Object.freeze(miniAppsRaw);

export const miniAppCategories: readonly string[] = Object.freeze([
  "Semua",
  ...Array.from(new Set(miniApps.filter((app) => app.implementationStatus === "implemented" && app.availabilityStatus === "active").map((app) => app.category))),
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
  return miniApps.filter((app) => app.availabilityStatus === "active");
}

export function getVisibleMiniApps(): MiniApp[] {
  return miniApps.filter((app) => app.availabilityStatus === "active" || app.availabilityStatus === "hidden");
}

export function getMiniAppsByCategory(category: string): MiniApp[] {
  const implemented = getImplementedMiniApps();
  if (category === "Semua") {
    return implemented;
  }
  return implemented.filter((app) => app.category === category);
}

export function getAvailableMiniAppsByCategory(category: string): MiniApp[] {
  const available = getAvailableMiniApps();
  if (category === "Semua") {
    return available;
  }
  return available.filter((app) => app.category === category);
}

export function searchMiniApps(query: string): MiniApp[] {
  const implemented = getImplementedMiniApps();
  const q = query.toLowerCase().trim();
  if (!q) {
    return implemented;
  }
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
  if (!q) {
    return available;
  }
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
  if (!q) {
    return availableByCategory;
  }
  return availableByCategory.filter(
    (app) =>
      app.name.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.tags?.some((tag) => tag.toLowerCase().includes(q))
  );
}