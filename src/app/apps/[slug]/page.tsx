import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { isSupabaseConfigured } from "@/lib/supabase/client"
import { createClient } from "@/lib/supabase/server"
import { getMiniAppElement } from "@/mini-apps/entry-points"
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry"
import { MiniAppShell } from "@/mini-apps/shell"
import MiniAppControls from "@/components/mini-apps/MiniAppControls"
import PermissionGate from "@/components/mini-apps/PermissionGate"
import MiniAppChangelog from "@/components/mini-apps/MiniAppChangelog"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const app = await getDynamicMiniAppBySlug(slug)
  return {
    title: app ? app.name : "Mini-app Tidak Ditemukan",
    description: app ? app.description : "Mini-app yang Anda cari tidak tersedia.",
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

  const isAnimeHub = app.slug === "anime-hub"

  return (
    <MiniAppShell
      title={app.name}
      description={app.description}
      category={app.category}
      version={app.version}
      backHref="/apps"
      backLabel="Mini-App"
      wide={isAnimeHub}
      hideHeader={isAnimeHub}
    >
      {!isAnimeHub && (
        <MiniAppControls
          miniAppId={app.id}
          miniAppName={app.name}
          latestVersion={app.version}
        />
      )}
      {miniAppElement}
      <PermissionGate
        miniAppId={app.id}
        declaredPermissions={app.permissions ?? []}
      />
      <MiniAppChangelog
        version={app.version}
        changelog={app.changelog}
        sourceAttribution={app.sourceAttribution}
      />
    </MiniAppShell>
  )
}
