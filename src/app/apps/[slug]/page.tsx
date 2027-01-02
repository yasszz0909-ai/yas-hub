import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { isSupabaseConfigured } from "@/lib/supabase/client"
import { createClient } from "@/lib/supabase/server"
import { getMiniAppElement } from "@/mini-apps/entry-points"
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry"
import { MiniAppShell } from "@/mini-apps/shell"
import MiniAppControls from "@/components/mini-apps/MiniAppControls"
import MiniAppHelpButton from "@/components/tutorial/MiniAppHelpButton"
import AnimeHubCatalogLinks from "@/app/apps/anime-hub/catalog-links"

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<Metadata> {
  const { slug } = await params
  const app = await getDynamicMiniAppBySlug(slug)
  if (!app) {
    return {
      title: "Mini-app Tidak Ditemukan",
      description: "Mini-app yang Anda cari tidak tersedia.",
    }
  }

  return {
    title: app.name,
    description: app.description,
    openGraph: {
      title: `${app.name} — Yas-Hub`,
      description: app.description,
      type: "website",
      siteName: "Yas-Hub",
    },
  }
}

export default async function MiniAppPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const app = await getDynamicMiniAppBySlug(slug)

  // Planned apps are never rendered
  if (!app || app.implementationStatus === "planned") {
    notFound()
  }

  // Only 'active' and 'hidden' (if implemented) are allowed for direct URL access
  // 'maintenance', 'coming-soon', 'disabled', 'deprecated' are rejected
  const allowedDirectAccess = ["active", "hidden"];
  if (!allowedDirectAccess.includes(app.availabilityStatus)) {
    notFound()
  }

  if (app.authRequired) {
    if (!isSupabaseConfigured()) {
      redirect(`/login?next=/apps/${app.slug}`)
    }
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      redirect(`/login?next=/apps/${app.slug}`)
    }
  }

  const miniAppElement = getMiniAppElement(app.entryPoint)
  const isAnimeHub = slug === "anime-hub"

  if (!miniAppElement) {
    return (
      <MiniAppShell
        title={app.name}
        description={app.description}
        category={app.category}
        version={app.version}
        backHref="/apps"
        backLabel="Mini-App"
        error={`MiniApp "${app.name}" belum memiliki komponen antarmuka yang terdaftar untuk entry point "${app.entryPoint || "-"}".`}
      >
        {null}
      </MiniAppShell>
    )
  }

  return (
    <MiniAppShell
      title={app.name}
      description={app.description}
      category={app.category}
      version={app.version}
      backHref="/apps"
      backLabel="Mini-App"
      hideHeader={isAnimeHub}
      hideFooter
    >
      {!isAnimeHub && (
        <MiniAppControls
          miniAppId={app.id}
          miniAppName={app.name}
          latestVersion={app.version}
        />
      )}
      {miniAppElement}
      {isAnimeHub && <AnimeHubCatalogLinks />}
      <MiniAppHelpButton slug={app.slug} />
    </MiniAppShell>
  )
}
