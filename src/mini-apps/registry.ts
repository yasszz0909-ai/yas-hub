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

export type {
  MiniApp,
  ImplementationStatus,
  AvailabilityStatus,
  MiniAppCategory,
};

const miniAppsRaw: MiniApp[] = [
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
    permissions: ["file:read", "file:write"],
    changelog: [
      {
        version: "1.0.0",
        date: "2024-01-20",
        summary: "Rilis stabil pertama konverter file lokal di browser.",
        changes: [
          "Mendukung konversi PNG, JPG, WEBP, TXT, MD, CSV, dan JSON.",
          "Pemrosesan 100% lokal di browser tanpa unggah ke server.",
        ],
      },
    ],
    sourceAttribution: { type: "in-house" },
    author: "Yas-Hub Team",
    createdAt: "2024-01-10T00:00:00Z",
    updatedAt: "2024-01-20T00:00:00Z",
  },
  {
    id: "json-formatter",
    slug: "json-formatter",
    name: "JSON Formatter",
    description: "Format, minify, urutkan key, dan validasi JSON secara lokal di browser.",
    category: "Developer Tools",
    implementationStatus: "implemented",
    availabilityStatus: "active",
    version: "1.0.0",
    icon: "🧩",
    authRequired: false,
    entryPoint: "json-formatter",
    tags: ["json", "formatter", "validator", "minify", "developer"],
    permissions: ["file:write"],
    changelog: [
      {
        version: "1.0.0",
        date: "2026-12-18",
        summary: "Rilis perdana JSON Formatter in-house Yas-Hub.",
        changes: [
          "Pretty print (2 spasi, 4 spasi, tab), minify, dan validasi dengan lokasi baris/kolom error.",
          "Pengurutan key opsional, contoh JSON, salin hasil, dan unduh .json.",
        ],
      },
    ],
    sourceAttribution: {
      type: "in-house",
      name: "Terinspirasi m-a-c-m/JsonFormatter",
      license: "MIT",
      url: "https://github.com/m-a-c-m/JsonFormatter",
    },
    author: "Yas-Hub Team",
    createdAt: "2026-12-18T00:00:00Z",
    updatedAt: "2026-12-18T00:00:00Z",
  },
  {
    id: "regex-tester",
    slug: "regex-tester",
    name: "Regex Tester",
    description: "Uji pola regular expression dengan sorotan hasil dan perlindungan ReDoS.",
    category: "Developer Tools",
    implementationStatus: "implemented",
    availabilityStatus: "active",
    version: "1.0.0",
    icon: "🔎",
    authRequired: false,
    entryPoint: "regex-tester",
    tags: ["regex", "regexp", "tester", "developer", "validasi"],
    permissions: [],
    changelog: [
      {
        version: "1.0.0",
        date: "2026-12-18",
        summary: "Rilis perdana Regex Tester dengan isolasi Web Worker.",
        changes: [
          "Dukungan flag g, i, m, s, u, sorotan kecocokan, dan capture groups.",
          "Batas panjang pola/input, deteksi quantifier bersarang, dan timeout perlindungan ReDoS.",
        ],
      },
    ],
    sourceAttribution: {
      type: "in-house",
      name: "Terinspirasi Dianaekaaa/finch",
      license: "MIT",
      url: "https://github.com/Dianaekaaa/finch",
    },
    author: "Yas-Hub Team",
    createdAt: "2026-12-18T00:00:00Z",
    updatedAt: "2026-12-18T00:00:00Z",
  },
  {
    id: "qr-generator",
    slug: "qr-generator",
    name: "QR Generator",
    description: "Buat kode QR untuk URL, teks, dan Wi-Fi dengan ekspor PNG atau SVG.",
    category: "Utilities",
    implementationStatus: "implemented",
    availabilityStatus: "active",
    version: "1.0.0",
    icon: "📱",
    authRequired: false,
    entryPoint: "qr-generator",
    tags: ["qr", "qrcode", "url", "wifi", "svg", "png"],
    permissions: ["file:write"],
    changelog: [
      {
        version: "1.0.0",
        date: "2026-12-18",
        summary: "Rilis perdana QR Generator lokal berbasis qrcode (MIT).",
        changes: [
          "Mendukung mode URL, teks, dan konfigurasi Wi-Fi (WPA/WEP/nopass).",
          "Unduh PNG, unduh/salin SVG, pilihan ukuran dan error correction level L/M/Q/H.",
        ],
      },
    ],
    sourceAttribution: {
      type: "open-source",
      name: "qrcode (npm)",
      license: "MIT",
      url: "https://github.com/soldair/node-qrcode",
    },
    author: "Yas-Hub Team",
    createdAt: "2026-12-18T00:00:00Z",
    updatedAt: "2026-12-18T00:00:00Z",
  },
  {
    id: "weather",
    slug: "weather",
    name: "Cuaca",
    description: "Informasi cuaca terkini (ditunda hingga ketentuan data sumber difinalisasi).",
    category: "Informasi",
    implementationStatus: "planned",
    availabilityStatus: "coming-soon",
    version: "0.1.0",
    icon: "🌤️",
    authRequired: false,
    tags: ["cuaca", "informasi"],
    permissions: [],
    sourceAttribution: {
      type: "in-house",
      name: "DEFERRED — Open-Meteo non-commercial only; MET Norway CC BY 4.0 requires User-Agent",
    },
    author: "Yas-Hub Team",
    createdAt: "2024-01-15T00:00:00Z",
    updatedAt: "2026-12-18T00:00:00Z",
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