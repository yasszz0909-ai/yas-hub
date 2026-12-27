import type { Metadata } from "next"
import MiniAppShell from "@/mini-apps/shell/MiniAppShell"
import ScheduleView from "@/mini-apps/anime-hub/components/ScheduleView"
import { requireAnimeHubAccess } from "@/lib/anime/access"

export const metadata: Metadata = {
  title: "Jadwal Tayang — AnimeHub",
  description: "Jadwal tayang anime per hari di AnimeHub.",
}

export default async function AnimeHubSchedulePage() {
  const app = await requireAnimeHubAccess("/apps/anime-hub/jadwal")

  return (
    <MiniAppShell
      title="Jadwal Tayang"
      description="Pilih hari untuk melihat jadwal tayang anime."
      category={app.category}
      version={app.version}
      backHref="/apps/anime-hub"
      backLabel="AnimeHub"
      wide
    >
      <ScheduleView />
    </MiniAppShell>
  )
}
