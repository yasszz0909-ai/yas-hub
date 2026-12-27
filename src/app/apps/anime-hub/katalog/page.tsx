import type { Metadata } from "next"
import MiniAppShell from "@/mini-apps/shell/MiniAppShell"
import CatalogView from "@/mini-apps/anime-hub/components/CatalogView"
import { requireAnimeHubAccess } from "@/lib/anime/access"

export const metadata: Metadata = {
  title: "Katalog Anime — AnimeHub",
  description: "Cari dan filter katalog anime di AnimeHub.",
}

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? ""
  return value ?? ""
}

export default async function AnimeHubCatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const app = await requireAnimeHubAccess("/apps/anime-hub/katalog")
  const params = await searchParams
  const initialStatus = readParam(params.status)
  const initialQuery = readParam(params.q)

  return (
    <MiniAppShell
      title="Katalog Anime"
      description="Cari anime dan saring berdasarkan genre, status, dan urutan."
      category={app.category}
      version={app.version}
      backHref="/apps/anime-hub"
      backLabel="AnimeHub"
      wide
    >
      <CatalogView
        initialStatus={initialStatus}
        initialQuery={initialQuery}
      />
    </MiniAppShell>
  )
}
