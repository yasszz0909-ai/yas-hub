import type { MetadataRoute } from "next";

import { getRoute, miniApps } from "@/mini-apps/registry";

function baseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "https://yas-hub-two.vercel.app";
}

export default function sitemap(): MetadataRoute.Sitemap {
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
    ...miniApps.map((app) => ({
      url: `${base}${getRoute(app.slug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
