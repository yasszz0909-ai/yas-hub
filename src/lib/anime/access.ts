import "server-only";
import { notFound, redirect } from "next/navigation";
import type { MiniApp } from "@/mini-apps/types";
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";

/**
 * Gerbang akses halaman AnimeHub.
 * Memeriksa status MiniApp (implemented, active/hidden) dan auth bila diwajibkan,
 * sama seperti route /apps/[slug].
 */
export async function requireAnimeHubAccess(nextPath: string): Promise<MiniApp> {
  const app = await getDynamicMiniAppBySlug("anime-hub");

  if (!app || app.implementationStatus === "planned") {
    notFound();
  }

  const allowedDirectAccess = ["active", "hidden"];
  if (!allowedDirectAccess.includes(app.availabilityStatus)) {
    notFound();
  }

  if (app.authRequired) {
    if (!isSupabaseConfigured()) {
      redirect(`/login?next=${encodeURIComponent(nextPath)}`);
    }
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      redirect(`/login?next=${encodeURIComponent(nextPath)}`);
    }
  }

  return app;
}
