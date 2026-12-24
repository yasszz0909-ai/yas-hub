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

  const query = await searchParams
  const titleParam = typeof query.t === "string" ? query.t.trim() : ""
  const isWatch = slug === "anime-hub" && query.view === "watch"

  if (isWatch) {
    const title = titleParam
      ? `${titleParam} — Tonton di AnimeHub`
      : "Tonton Anime di AnimeHub"
    const description = titleParam
      ? `Streaming ${titleParam} sub Indo di AnimeHub Yas-Hub. Pilih server, kualitas, dan lanjutkan dari episode terakhir.`
      : "Streaming anime sub Indo di AnimeHub Yas-Hub dengan banyak sumber dan pemutar cepat."
    const ogImage = `/api/og/anime?title=${encodeURIComponent(titleParam || "AnimeHub")}`
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "video.other",
        siteName: "Yas-Hub",
        images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImage],
      },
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
