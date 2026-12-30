import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry"
import { MiniAppShell } from "@/mini-apps/shell"
import AnimeHubApp from "@/mini-apps/anime-hub"
import MiniAppHelpButton from "@/components/tutorial/MiniAppHelpButton"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const pretty = slug
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ")

  return {
    title: `Tonton ${pretty} — AnimeHub`,
    description: `Streaming ${pretty} Sub Indo di AnimeHub dengan pemutar terverifikasi.`,
    openGraph: {
      title: `${pretty} — AnimeHub`,
      description: `Streaming ${pretty} Sub Indo di AnimeHub.`,
      type: "video.tv_show",
      siteName: "Yas-Hub",
    },
  }
}

export default async function AnimeHubWatchPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const app = await getDynamicMiniAppBySlug("anime-hub")

  if (!app || app.implementationStatus === "planned") notFound()

  const allowedDirectAccess = ["active", "hidden"]
  if (!allowedDirectAccess.includes(app.availabilityStatus)) notFound()

  return (
    <MiniAppShell
      title={app.name}
      description={app.description}
      category={app.category}
      version={app.version}
      backHref="/apps/anime-hub"
      backLabel="AnimeHub"
      hideHeader
      hideFooter
    >
      <AnimeHubApp watchSlug={slug} />
      <MiniAppHelpButton slug={app.slug} />
    </MiniAppShell>
  )
}
