import type { Metadata } from "next"
import SectionTitle from "@/components/Common/SectionTitle"
import FavoritesView from "@/components/dashboard/FavoritesView"
import AnimeFavorites from "@/components/animehub/AnimeFavorites"
import { getDynamicAvailableMiniApps } from "@/mini-apps/dynamic-registry"

export const metadata: Metadata = {
  title: "Favorit",
  description: "Daftar MiniApp favorit yang Anda simpan di Yas-Hub.",
}

export default async function FavoritPage() {
  const apps = await getDynamicAvailableMiniApps()

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <SectionTitle
            title="MiniApp Favorit"
            paragraph="Akses cepat ke alat yang Anda tandai dengan ikon hati."
            width="680px"
            mb="16px"
            as="h1"
          />
        </div>
        <FavoritesView allApps={apps} />

        <div className="mt-10">
          <SectionTitle
            title="Anime Favorit"
            paragraph="Judul AnimeHub yang Anda simpan dari halaman tonton."
            width="680px"
            mb="16px"
            as="h2"
          />
          <AnimeFavorites />
        </div>
      </div>
    </section>
  )
}
