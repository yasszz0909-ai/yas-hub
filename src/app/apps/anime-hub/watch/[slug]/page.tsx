import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { snapshotDetail } from "@/lib/animehub/snapshot"
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry"
import { MiniAppShell } from "@/mini-apps/shell"
import AnimeHubApp from "@/mini-apps/anime-hub"
import MiniAppHelpButton from "@/components/tutorial/MiniAppHelpButton"

function plainText(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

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

  const detail = await snapshotDetail(slug).catch(() => null)
  const title = plainText(detail?.anime.title) || pretty
  const synopsis = plainText(detail?.anime.synopsis)
  const description = synopsis
    ? `${synopsis.slice(0, 180)}${synopsis.length > 180 ? "…" : ""} — Streaming ${title} Sub Indo di AnimeHub.`
    : `Streaming ${title} Sub Indo di AnimeHub dengan pemutar terverifikasi.`
  const poster = detail?.anime.posterUrl ?? undefined

  return {
    title: `Tonton ${title} — AnimeHub`,
    description,
    alternates: { canonical: `/apps/anime-hub/watch/${slug}` },
    openGraph: {
      title: `${title} — AnimeHub`,
      description,
      type: "video.tv_show",
      siteName: "Yas-Hub",
      ...(poster ? { images: [{ url: poster }] } : {}),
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
