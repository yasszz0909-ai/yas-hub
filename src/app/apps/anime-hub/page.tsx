import type { Metadata } from "next"
import MiniAppShell from "@/mini-apps/shell/MiniAppShell"
import HomeView from "@/mini-apps/anime-hub/components/HomeView"
import AnimeHubExtras from "./_extras"
import { requireAnimeHubAccess } from "@/lib/anime/access"

export const metadata: Metadata = {
  title: "AnimeHub — Yas-Hub",
  description:
    "Katalog anime dan pemutar episode dengan arsitektur hybrid 3 lapisan.",
}

export default async function AnimeHubHomePage() {
  const app = await requireAnimeHubAccess("/apps/anime-hub")

  return (
    <MiniAppShell
      title="AnimeHub"
      description="Katalog anime dan pemutar episode dengan arsitektur hybrid 3 lapisan."
      category={app.category}
      version={app.version}
      backHref="/apps"
      backLabel="Mini-App"
      wide
    >
      <HomeView />
      <AnimeHubExtras />
    </MiniAppShell>
  )
}
