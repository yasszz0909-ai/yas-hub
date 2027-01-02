import type { Metadata } from "next"
import { Bot, GraduationCap, Languages, Palette, Sparkles } from "lucide-react"
import LanguageSwitcher from "@/components/Common/LanguageSwitcher"
import SettingsPanel from "@/components/settings/SettingsPanel"
import ThemePreference from "@/components/settings/ThemePreference"
import MotionPreference from "@/components/settings/MotionPreference"
import MascotSettings from "@/components/settings/MascotSettings"
import TourReplayButton from "@/components/tutorial/TourReplayButton"
import TourList from "@/components/tutorial/TourList"

export const metadata: Metadata = {
  title: "Pengaturan",
  description:
    "Atur mode tampilan, gaya animasi, maskot, tutorial, dan bahasa Yas-Hub.",
}

export default function PengaturanPage() {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <p className="ui-muted mb-2 text-xs font-semibold uppercase tracking-[0.18em]">
            Yas-Hub
          </p>
          <h1 className="ui-heading mb-2 text-3xl font-bold sm:text-4xl">
            Pengaturan
          </h1>
          <p className="ui-muted max-w-2xl text-sm sm:text-base">
            Tema tiap Mini App permanen dan mengikuti Mini App yang dibuka. Di
            sini Anda mengatur tampilan, animasi, maskot, tur, dan bahasa.
          </p>
        </header>

        <div className="grid gap-5">
          <SettingsPanel
            id="mode-tampilan"
            title="Mode Tampilan"
            description="Pilih terang, gelap, atau ikuti preferensi perangkat."
            icon={<Palette className="h-4 w-4" />}
          >
            <ThemePreference />
          </SettingsPanel>

          <SettingsPanel
            id="gaya-animasi"
            title="Gaya Animasi"
            description="Tentukan gerakan transisi dan efek kartu di seluruh Yas-Hub."
            icon={<Sparkles className="h-4 w-4" />}
          >
            <MotionPreference />
          </SettingsPanel>

          <SettingsPanel
            id="maskot"
            title="Maskot"
            description="Atur maskot Live2D: tampil, suara, obrolan otomatis, dan ukuran."
            icon={<Bot className="h-4 w-4" />}
          >
            <MascotSettings />
          </SettingsPanel>

          <SettingsPanel
            id="tutorial"
            title="Tutorial"
            description="Putar ulang tur pengenalan atau tur tiap Mini App."
            icon={<GraduationCap className="h-4 w-4" />}
          >
            <TourReplayButton />
            <TourList />
          </SettingsPanel>

          <SettingsPanel
            id="bahasa"
            title="Bahasa"
            description="Pilih bahasa antarmuka Yas-Hub."
            icon={<Languages className="h-4 w-4" />}
          >
            <LanguageSwitcher />
          </SettingsPanel>
        </div>
      </div>
    </section>
  )
}
