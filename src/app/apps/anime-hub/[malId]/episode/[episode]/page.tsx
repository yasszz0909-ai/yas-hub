import { cache } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import MiniAppShell from "@/mini-apps/shell/MiniAppShell"
import EpisodeView from "@/mini-apps/anime-hub/components/EpisodeView"
import { getCatalogDetail } from "@/lib/anime/catalog"
import { requireAnimeHubAccess } from "@/lib/anime/access"

const getDetail = cache(getCatalogDetail)

function parsePositiveInt(value: string): number | null {
  const number = Number(value)
  if (!Number.isInteger(number) || number <= 0) return null
  return number
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ malId: string; episode: string }>
}): Promise<Metadata> {
  const { malId, episode } = await params
  const id = parsePositiveInt(malId)
  const episodeNumber = parsePositiveInt(episode)

  if (!id || !episodeNumber) {
    return {
      title: "Episode Tidak Ditemukan",
      description: "Nomor episode tidak valid.",
    }
  }

  const catalog = await getDetail(id)
  const title = catalog.data?.titleRomaji || "Anime"

  return {
    title: `Episode ${episodeNumber} — ${title} — AnimeHub`,
    description: `Tonton ${title} episode ${episodeNumber} di AnimeHub.`,
  }
}

export default async function AnimeHubEpisodePage({
  params,
}: {
  params: Promise<{ malId: string; episode: string }>
}) {
  const { malId, episode } = await params
  const id = parsePositiveInt(malId)
  const episodeNumber = parsePositiveInt(episode)

  if (!id || !episodeNumber) {
    notFound()
  }

  const app = await requireAnimeHubAccess(
    `/apps/anime-hub/${id}/episode/${episodeNumber}`
  )
  const catalog = await getDetail(id)
  const title = catalog.data?.titleRomaji || "Putar Episode"

  return (
    <MiniAppShell
      title={title}
      description={`Episode ${episodeNumber}`}
      category={app.category}
      version={app.version}
      backHref={`/apps/anime-hub/${id}`}
      backLabel="Detail Anime"
      wide
    >
      <EpisodeView
        key={`${id}-${episodeNumber}`}
        malId={id}
        episode={episodeNumber}
        initialTitle={catalog.data?.titleRomaji}
      />
    </MiniAppShell>
  )
}
