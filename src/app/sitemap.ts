import type { MetadataRoute } from "next";

import { loadSnapshotCatalog } from "@/lib/animehub/snapshot";
import { getRoute, miniApps } from "@/mini-apps/registry";

// Sitemap adalah Route Handler yang di-cache secara default. Batasi umur
// cache agar URL watch baru ikut terindeks tanpa menunggu deploy berikutnya.
export const revalidate = 3600;

function baseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "https://yas-hub-two.vercel.app";
}

function animeHubRoutes(base: string): MetadataRoute.Sitemap {
  return [{ path: "/apps/anime-hub", priority: 0.9 }].map((route) => ({
    url: `${base}${route.path}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: route.priority,
  }));
}

async function animeWatchRoutes(base: string): Promise<MetadataRoute.Sitemap> {
  // Hanya judul PLAYABLE yang diindeks: halaman HIDDEN/COMING_SOON kosong
  // dan bisa dinilai Google sebagai konten tipis.
  try {
    const { items } = await loadSnapshotCatalog();
    return items
      .filter((anime) => anime.publicationStatus === "PLAYABLE")
      .map((anime) => ({
        url: `${base}/apps/anime-hub/watch/${anime.slug}`,
        lastModified: anime.updatedAt ? new Date(anime.updatedAt) : new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = baseUrl();
  const now = new Date();

  const staticRoutes: Array<{ path: string; priority: number }> = [
    { path: "/", priority: 1 },
    { path: "/apps", priority: 0.8 },
    { path: "/stories", priority: 0.6 },
    { path: "/pengumuman", priority: 0.7 },
    { path: "/changelog", priority: 0.6 },
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${base}${route.path === "/" ? "/" : route.path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: route.priority,
    })),
    ...miniApps
      .filter(
        (app) =>
          app.implementationStatus !== "planned" && app.slug !== "anime-hub"
      )
      .map((app) => ({
        url: `${base}${getRoute(app.slug)}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ...animeHubRoutes(base),
    ...(await animeWatchRoutes(base)),
  ];
}
