import type { Metadata } from "next"
import LanguageSwitcher from "@/components/Common/LanguageSwitcher"
import ThemePreference from "@/components/settings/ThemePreference"
import MotionPreference from "@/components/settings/MotionPreference"
import TourReplayButton from "@/components/tutorial/TourReplayButton"
import TourList from "@/components/tutorial/TourList"

export const metadata: Metadata = {
  title: "Pengaturan",
  description:
    "Atur mode terang atau gelap. Tema tiap Mini App permanen dan otomatis mengikuti Mini App yang dibuka.",
}

export default function PengaturanPage() {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <p className="ui-muted mb-2 text-xs font-semibold">Yas-Hub</p>
          <h1 className="ui-heading mb-2 text-3xl font-bold sm:text-4xl">
            Pengaturan
          </h1>
          <p className="ui-muted max-w-2xl">
            Tiap Mini App punya tema sendiri yang permanen. Di sini Anda
            hanya memilih mode terang atau gelap.
          </p>
        </header>

        <section className="mb-8" aria-labelledby="mode-tampilan">
          <h2
            id="mode-tampilan"
            className="ui-heading mb-3 text-lg font-semibold"
          >
            Mode Tampilan
          </h2>
          <ThemePreference />
        </section>

        <section className="mb-8" aria-labelledby="gaya-animasi">
          <h2
            id="gaya-animasi"
            className="ui-heading mb-3 text-lg font-semibold"
          >
            Gaya Animasi
          </h2>
          <MotionPreference />
        </section>

        <section className="mb-8" aria-labelledby="tutorial">
          <h2 id="tutorial" className="ui-heading mb-3 text-lg font-semibold">
            Tutorial
          </h2>
          <TourReplayButton />
          <TourList />
        </section>

        <div className="mb-6">
          <LanguageSwitcher />
        </div>
      </div>
    </section>
  )
}
