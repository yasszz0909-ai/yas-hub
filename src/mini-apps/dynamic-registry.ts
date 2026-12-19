import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { isSupabaseSchemaMissingError } from "@/lib/api-utils";
import { miniApps as staticRegistryMiniApps } from "./registry";
import type {
  MiniApp,
  ImplementationStatus,
  AvailabilityStatus,
  MiniAppCategory,
} from "./types";

/**
 * Dynamic MiniApp registry with strict cache isolation.
 *
 * Security design:
 * - The shared module-level cache (`cachedPublicMiniApps`) ONLY stores public,
 *   anonymous-safe `availability_status = 'active'` rows fetched with a
 *   stateless anon client (no user cookies or sessions).
 * - Session-scoped queries (e.g., admin or direct lookup of non-active rows)
 *   bypass the shared cache completely so data can never leak across users.
 * - Falls back cleanly to the canonical static registry when Supabase is not
 *   configured, missing schema, or unreachable.
 */

let cachedPublicMiniApps: MiniApp[] | null = null;
let cacheTimestamp = 0;
let cacheGeneration = 0;
let inFlightPublicFetch: Promise<MiniApp[]> | null = null;
const CACHE_TTL = 30 * 1000; // 30 seconds

function getStaticFallbackMiniApps(): MiniApp[] {
  return [...staticRegistryMiniApps];
}

function mapRowToMiniApp(row: Record<string, unknown>): MiniApp {
  const slug = String(row.slug ?? "");
  const staticMatch = staticRegistryMiniApps.find(
    (app) => app.id === row.id || app.slug === slug
  );

  return {
    id: String(row.id ?? ""),
    slug,
    name: String(row.name ?? ""),
    description: String(row.description ?? ""),
    category: String(row.category ?? "Utilities") as MiniAppCategory,
    implementationStatus: String(
      row.implementation_status ?? "planned"
    ) as ImplementationStatus,
    availabilityStatus: String(
      row.availability_status ?? "coming-soon"
    ) as AvailabilityStatus,
    version: String(row.version ?? "1.0.0"),
    icon: String(row.icon ?? "📦"),
    authRequired: Boolean(row.auth_required),
    entryPoint:
      typeof row.entry_point === "string" && row.entry_point.trim() !== ""
        ? row.entry_point
        : undefined,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    permissions: Array.isArray(row.permissions)
      ? (row.permissions as string[])
      : [],
    dependencies: staticMatch?.dependencies,
    changelog: staticMatch?.changelog,
    sourceAttribution: staticMatch?.sourceAttribution,
    author: typeof row.author === "string" ? row.author : "Yas-Hub Team",
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function createStatelessAnonClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}

/**
 * Fetches public, active MiniApps safely using a stateless anon client
 * and stores them in the shared public cache with TTL, in-flight deduplication,
 * and generation guard.
 */
export async function fetchPublicMiniApps(): Promise<MiniApp[]> {
  if (!isSupabaseConfigured()) {
    return getStaticFallbackMiniApps();
  }

  const now = Date.now();
  if (cachedPublicMiniApps && now - cacheTimestamp < CACHE_TTL) {
    return cachedPublicMiniApps;
  }

  if (inFlightPublicFetch) {
    return inFlightPublicFetch;
  }

  const myGeneration = ++cacheGeneration;

  const fetchPromise = (async () => {
    try {
      const supabase = createStatelessAnonClient();
      const { data, error } = await supabase
        .from("mini_apps")
        .select("*")
        .eq("availability_status", "active")
        .order("sort_order", { ascending: true });

      if (error || !data || data.length === 0) {
        if (error && !isSupabaseSchemaMissingError(error)) {
          console.warn(
            "Unable to query public mini_apps, using static fallback:",
            error.message
          );
        }
        const fallbackApps = getStaticFallbackMiniApps();
        if (cacheGeneration === myGeneration) {
          cachedPublicMiniApps = fallbackApps;
          cacheTimestamp = Date.now();
        }
        return fallbackApps;
      }

      const appsFromDb = data.map((row) =>
        mapRowToMiniApp(row as Record<string, unknown>)
      );

      const dbSlugs = new Set(appsFromDb.map((a) => a.slug));
      const apps = [...appsFromDb];
      for (const staticApp of staticRegistryMiniApps) {
        if (!dbSlugs.has(staticApp.slug) && staticApp.availabilityStatus === "active") {
          apps.push(staticApp);
        }
      }

      validateFetchedApps(apps);

      if (cacheGeneration === myGeneration) {
        cachedPublicMiniApps = apps;
        cacheTimestamp = Date.now();
      }
      return apps;
    } catch {
      const fallbackApps = getStaticFallbackMiniApps();
      if (cacheGeneration === myGeneration) {
        cachedPublicMiniApps = fallbackApps;
        cacheTimestamp = Date.now();
      }
      return fallbackApps;
    } finally {
      if (inFlightPublicFetch === fetchPromise) {
        inFlightPublicFetch = null;
      }
    }
  })();

  inFlightPublicFetch = fetchPromise;
  return fetchPromise;
}

/**
 * Backward-compatible alias for fetching public MiniApps.
 */
export async function fetchMiniAppsFromDatabase(): Promise<MiniApp[]> {
  return fetchPublicMiniApps();
}

/**
 * Uncached, request-scoped lookup by slug using the caller's session cookies.
 * Never writes into the shared public cache so hidden/admin apps cannot leak.
 */
export async function getDynamicMiniAppBySlug(
  slug: string
): Promise<MiniApp | undefined> {
  const staticMatch = staticRegistryMiniApps.find((app) => app.slug === slug);

  if (!isSupabaseConfigured()) {
    return staticMatch;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("mini_apps")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        return staticMatch;
      }
      return staticMatch;
    }

    if (!data) {
      // Check if DB has any rows; if table is empty, fall back to static registry
      const { count } = await supabase
        .from("mini_apps")
        .select("id", { count: "exact", head: true });
      if (!count) {
        return staticMatch;
      }
      return undefined;
    }

    return mapRowToMiniApp(data as Record<string, unknown>);
  } catch {
    return staticMatch;
  }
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
 * Invalidates the shared public cache after admin mutations.
 * Increments generation so any stale in-flight request cannot repopulate old data.
 */
export function clearMiniAppsCache(): void {
  cachedPublicMiniApps = null;
  cacheTimestamp = 0;
  cacheGeneration++;
}

export async function getDynamicMiniApps(): Promise<MiniApp[]> {
  return fetchPublicMiniApps();
}

export async function getDynamicMiniAppById(
  id: string
): Promise<MiniApp | undefined> {
  const apps = await fetchPublicMiniApps();
  return apps.find((app) => app.id === id);
}

export async function getDynamicImplementedMiniApps(): Promise<MiniApp[]> {
  const apps = await fetchPublicMiniApps();
  return apps.filter((app) => app.implementationStatus === "implemented");
}

export async function getDynamicAvailableMiniApps(): Promise<MiniApp[]> {
  const apps = await fetchPublicMiniApps();
  return apps.filter(
    (app) =>
      app.implementationStatus === "implemented" &&
      app.availabilityStatus === "active"
  );
}

export async function getDynamicVisibleMiniApps(): Promise<MiniApp[]> {
  const apps = await fetchPublicMiniApps();
  return apps.filter(
    (app) =>
      app.availabilityStatus === "active" ||
      app.availabilityStatus === "hidden"
  );
}

export async function getDynamicMiniAppsByCategory(
  category: string
): Promise<MiniApp[]> {
  const apps = await getDynamicImplementedMiniApps();
  if (category === "Semua") return apps;
  return apps.filter((app) => app.category === category);
}

export async function getDynamicAvailableMiniAppsByCategory(
  category: string
): Promise<MiniApp[]> {
  const apps = await getDynamicAvailableMiniApps();
  if (category === "Semua") return apps;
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

export async function searchDynamicAvailableMiniApps(
  query: string
): Promise<MiniApp[]> {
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

export async function searchDynamicAvailableMiniAppsByCategory(
  category: string,
  query: string
): Promise<MiniApp[]> {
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