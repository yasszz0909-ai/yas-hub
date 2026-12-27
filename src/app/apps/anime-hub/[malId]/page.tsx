import { cache } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import MiniAppShell from "@/mini-apps/shell/MiniAppShell"
import DetailView from "@/mini-apps/anime-hub/components/DetailView"
import { getCatalogDetail } from "@/lib/anime/catalog"
import { requireAnimeHubAccess } from "@/lib/anime/access"

const getDetail = cache(getCatalogDetail)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ malId: string }>
}): Promise<Metadata> {
  const { malId } = await params
  const id = Number(malId)

  if (!Number.isInteger(id) || id <= 0) {
    return {
      title: "Anime Tidak Ditemukan",
      description: "ID anime tidak valid.",
    }
  }

  const catalog = await getDetail(id)
  const title = catalog.data?.titleRomaji || "Anime"

  return {
    title: `${title} — AnimeHub`,
    description: catalog.data?.synopsis || `Detail anime ${title}`,
    openGraph: {
      title: `${title} — AnimeHub`,
      description: catalog.data?.synopsis || `Detail anime ${title}`,
      type: "website",
      siteName: "Yas-Hub",
    },
  }
}

export default async function AnimeHubDetailPage({
  params,
}: {
  params: Promise<{ malId: string }>
}) {
  const { malId } = await params
  const id = Number(malId)

  if (!Number.isInteger(id) || id <= 0) {
    notFound()
  }

  const app = await requireAnimeHubAccess(`/apps/anime-hub/${id}`)
  const catalog = await getDetail(id)
  const title = catalog.data?.titleRomaji || "Detail Anime"

  return (
    <MiniAppShell
      title={title}
      description="Informasi anime dan daftar episode."
      category={app.category}
      version={app.version}
      backHref="/apps/anime-hub"
      backLabel="AnimeHub"
      wide
    >
      <DetailView key={id} malId={id} />
    </MiniAppShell>
  )
}
