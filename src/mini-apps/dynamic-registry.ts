import { createClient } from "@/lib/supabase/server";
import type { MiniApp, ImplementationStatus, AvailabilityStatus, MiniAppCategory } from "./types";

/**
 * Dynamic registry that fetches MiniApps from Supabase database.
 * Falls back to static registry if database is not configured or query fails.
 */

let cachedMiniApps: MiniApp[] | null = null;
let cacheTimestamp = 0;
let cacheGeneration = 0;
let inFlightFetch: Promise<MiniApp[]> | null = null;
const CACHE_TTL = 30 * 1000; // 30 seconds - reduced from 1 minute for security

export async function fetchMiniAppsFromDatabase(): Promise<MiniApp[]> {
  // Return cached data if still valid
  const now = Date.now();
  const currentGeneration = cacheGeneration;
  if (cachedMiniApps && now - cacheTimestamp < CACHE_TTL) {
    return cachedMiniApps;
  }

  // If there's already an in-flight fetch, wait for it (request deduplication)
  if (inFlightFetch) {
    return inFlightFetch;
  }

  // Increment generation to mark a new fetch cycle
  const myGeneration = ++cacheGeneration;

  // Create the fetch promise
  const fetchPromise = (async () => {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("mini_apps")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) {
        console.warn("Failed to fetch mini apps from database, using static fallback:", error.message);
        return getStaticFallbackMiniApps();
      }

      if (!data || data.length === 0) {
        console.warn("No mini apps found in database, using static fallback");
        return getStaticFallbackMiniApps();
      }

      // Transform database records to MiniApp type
      const apps: MiniApp[] = data.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        category: row.category as MiniAppCategory,
        implementationStatus: row.implementation_status as ImplementationStatus,
        availabilityStatus: row.availability_status as AvailabilityStatus,
        version: row.version,
        icon: row.icon,
        authRequired: row.auth_required,
        entryPoint: row.entry_point || undefined,
        tags: row.tags || [],
        permissions: row.permissions || [],
        author: row.author,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      // Validate the fetched apps
      validateFetchedApps(apps);

      // Only update cache if this is still the latest generation
      // This prevents stale data from overwriting newer cache
      if (cacheGeneration === myGeneration) {
        cachedMiniApps = apps;
        cacheTimestamp = Date.now();
      }

      return apps;
    } catch (error) {
      console.warn("Unexpected error fetching mini apps from database, using static fallback:", error);
      return getStaticFallbackMiniApps();
    } finally {
      // Clear in-flight fetch after completion
      if (inFlightFetch === fetchPromise) {
        inFlightFetch = null;
      }
    }
  })();

  inFlightFetch = fetchPromise;
  return fetchPromise;
}

/**
 * Static fallback MiniApps - mirrors the static registry in registry.ts
 * Used when database is unavailable or not configured
 */
function getStaticFallbackMiniApps(): MiniApp[] {
  return [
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
      entryPoint: undefined,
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
}

function validateFetchedApps(apps: MiniApp[]): void {
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenEntryPoints = new Set<string>();

  for (const app of apps) {
    if (seenIds.has(app.id)) {
      console.warn(`Duplicate MiniApp id: ${app.id}`);
    }
    seenIds.add(app.id);

    if (seenSlugs.has(app.slug)) {
      console.warn(`Duplicate MiniApp slug: ${app.slug}`);
    }
    seenSlugs.add(app.slug);

    if (app.entryPoint) {
      if (seenEntryPoints.has(app.entryPoint)) {
        console.warn(`Duplicate entryPoint: ${app.entryPoint}`);
      }
      seenEntryPoints.add(app.entryPoint);
    }
  }
}

/**
 * Clear the cache - useful after admin mutations
 * Increments generation to invalidate any in-flight fetch
 */
export function clearMiniAppsCache(): void {
  cachedMiniApps = null;
  cacheTimestamp = 0;
  cacheGeneration++;
}

/**
 * Re-export registry functions that work with dynamic data
 * These are async versions that fetch from database
 */
export async function getDynamicMiniApps(): Promise<MiniApp[]> {
  return fetchMiniAppsFromDatabase();
}

export async function getDynamicMiniAppBySlug(slug: string): Promise<MiniApp | undefined> {
  const apps = await fetchMiniAppsFromDatabase();
  return apps.find((app) => app.slug === slug);
}

export async function getDynamicMiniAppById(id: string): Promise<MiniApp | undefined> {
  const apps = await fetchMiniAppsFromDatabase();
  return apps.find((app) => app.id === id);
}

export async function getDynamicImplementedMiniApps(): Promise<MiniApp[]> {
  const apps = await fetchMiniAppsFromDatabase();
  return apps.filter((app) => app.implementationStatus === "implemented");
}

export async function getDynamicAvailableMiniApps(): Promise<MiniApp[]> {
  const apps = await fetchMiniAppsFromDatabase();
  return apps.filter((app) => app.availabilityStatus === "active");
}

export async function getDynamicVisibleMiniApps(): Promise<MiniApp[]> {
  const apps = await fetchMiniAppsFromDatabase();
  return apps.filter((app) => app.availabilityStatus === "active" || app.availabilityStatus === "hidden");
}

export async function getDynamicMiniAppsByCategory(category: string): Promise<MiniApp[]> {
  const apps = await getDynamicImplementedMiniApps();
  if (category === "Semua") {
    return apps;
  }
  return apps.filter((app) => app.category === category);
}

export async function getDynamicAvailableMiniAppsByCategory(category: string): Promise<MiniApp[]> {
  const apps = await getDynamicAvailableMiniApps();
  if (category === "Semua") {
    return apps;
  }
  return apps.filter((app) => app.category === category);
}

export async function searchDynamicMiniApps(query: string): Promise<MiniApp[]> {
  const apps = await getDynamicImplementedMiniApps();
  const q = query.toLowerCase().trim();
  if (!q) return apps;
  return apps.filter(
    (app) =>
      app.name.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.tags?.some((tag) => tag.toLowerCase().includes(q))
  );
}

export async function searchDynamicAvailableMiniApps(query: string): Promise<MiniApp[]> {
  const apps = await getDynamicAvailableMiniApps();
  const q = query.toLowerCase().trim();
  if (!q) return apps;
  return apps.filter(
    (app) =>
      app.name.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.tags?.some((tag) => tag.toLowerCase().includes(q))
  );
}

export async function searchDynamicAvailableMiniAppsByCategory(category: string, query: string): Promise<MiniApp[]> {
  const apps = await getDynamicAvailableMiniAppsByCategory(category);
  const q = query.toLowerCase().trim();
  if (!q) return apps;
  return apps.filter(
    (app) =>
      app.name.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.tags?.some((tag) => tag.toLowerCase().includes(q))
  );
}

export async function getDynamicMiniAppCategories(): Promise<string[]> {
  const apps = await getDynamicAvailableMiniApps();
  const categories = Array.from(new Set(apps.map((app) => app.category)));
  return ["Semua", ...categories];
}

export function getRoute(slug: string): string {
  return `/apps/${slug}`;
}