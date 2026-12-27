import type { Metadata } from "next";

import MiniAppShell from "@/mini-apps/shell/MiniAppShell";
import LibraryView from "@/mini-apps/anime-hub/components/LibraryView";
import { requireAnimeHubAccess } from "@/lib/anime/access";

export const metadata: Metadata = {
  title: "Pustaka Anime — AnimeHub",
  description:
    "Simpan progres tontonan, favorit, dan skor pribadi anime di AnimeHub.",
};

export default async function AnimeHubLibraryPage() {
  const app = await requireAnimeHubAccess("/apps/anime-hub/pustaka");

  return (
    <MiniAppShell
      title="Pustaka Anime"
      description="Progres tontonan, favorit, dan rekomendasi dari daftar pribadimu."
      category={app.category}
      version={app.version}
      backHref="/apps/anime-hub"
      backLabel="AnimeHub"
      wide
    >
      <LibraryView />
    </MiniAppShell>
  );
}
