import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { snapshotDetail } from "@/lib/animehub/snapshot"
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry"
import { MiniAppShell } from "@/mini-apps/shell"
import AnimeHubApp from "@/mini-apps/anime-hub"
import AnimeHubRelatedTitles from "../../related-titles"
import MiniAppHelpButton from "@/components/tutorial/MiniAppHelpButton"

function plainText(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL
  if (configured) return configured.replace(/\/+$/, "")
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return "https://yas-hub-two.vercel.app"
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

  const detail = await snapshotDetail(slug).catch(() => null)
  const description = plainText(detail?.anime.synopsis)
  const jsonLd = detail
    ? {
        "@context": "https://schema.org",
        "@type": "TVSeries",
        name: detail.anime.title,
        url: `${siteUrl()}/apps/anime-hub/watch/${slug}`,
        ...(detail.anime.posterUrl ? { image: detail.anime.posterUrl } : {}),
        ...(description ? { description } : {}),
        ...(detail.anime.year ? { datePublished: String(detail.anime.year) } : {}),
        ...(detail.anime.genres?.length ? { genre: detail.anime.genres } : {}),
        ...(detail.anime.totalEpisodes ? { numberOfEpisodes: detail.anime.totalEpisodes } : {}),
        inLanguage: "id",
      }
    : null

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: `${siteUrl()}/` },
      { "@type": "ListItem", position: 2, name: "AnimeHub", item: `${siteUrl()}/apps/anime-hub` },
      {
        "@type": "ListItem",
        position: 3,
        name: detail?.anime.title ?? slug,
        item: `${siteUrl()}/apps/anime-hub/watch/${slug}`,
      },
    ],
  }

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
      {jsonLd ? (
        <script
          type="application/ld+json"
          // JSON-LD dirender server-side; `<` di-escape agar tidak bisa menutup
          // tag script lebih awal.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c"),
        }}
      />
      <AnimeHubApp watchSlug={slug} />
      <AnimeHubRelatedTitles slug={slug} />
      <MiniAppHelpButton slug={app.slug} />
    </MiniAppShell>
  )
}
