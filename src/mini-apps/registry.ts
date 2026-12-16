import type { MiniApp, MiniAppStatus } from "./types"

export type { MiniApp, MiniAppStatus };

const miniAppsRaw: MiniApp[] = [
  {
    id: "weather",
    slug: "weather",
    name: "Cuaca",
    description: "Informasi cuaca terkini untuk kota Anda.",
    icon: "🌤️",
    category: "Informasi",
    status: "coming-soon",
    route: "/apps/weather",
    entryPoint: "",
  },
  {
    id: "file-converter",
    slug: "file-converter",
    name: "File Converter",
    description: "Konversi file gambar, teks, dan data secara lokal di browser.",
    icon: "🔄",
    category: "Utilitas",
    status: "implemented",
    route: "/apps/file-converter",
    entryPoint: "file-converter",
  },
];

function validateMiniApps(apps: MiniApp[]): void {
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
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

    if (app.status === "implemented" && (!app.entryPoint || app.entryPoint.trim() === "")) {
      errors.push(`MiniApp "${app.name}" (slug: ${app.slug}) ditandai implemented tetapi entryPoint kosong.`);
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
  ...Array.from(new Set(miniApps.filter((app) => app.status === "implemented").map((app) => app.category))),
]);

export function getMiniAppBySlug(slug: string): MiniApp | undefined {
  return miniApps.find((app) => app.slug === slug);
}

export function getMiniAppById(id: string): MiniApp | undefined {
  return miniApps.find((app) => app.id === id);
}

export function getImplementedMiniApps(): MiniApp[] {
  return miniApps.filter((app) => app.status === "implemented");
}

export function getMiniAppsByCategory(category: string): MiniApp[] {
  const implemented = getImplementedMiniApps();
  if (category === "Semua") {
    return implemented;
  }
  return implemented.filter((app) => app.category === category);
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
      app.description.toLowerCase().includes(q)
  );
}
