import type { Metadata } from "next"
import { Bot, GraduationCap, Languages, Palette, RotateCcw, Sparkles } from "lucide-react"
import LanguageSwitcher from "@/components/Common/LanguageSwitcher"
import Reveal from "@/components/Common/Reveal"
import SettingsPanel from "@/components/settings/SettingsPanel"
import ThemePreference from "@/components/settings/ThemePreference"
import MotionPreference from "@/components/settings/MotionPreference"
import MotionIntensity from "@/components/settings/MotionIntensity"
import ResetSettings from "@/components/settings/ResetSettings"
import MascotSettings from "@/components/settings/MascotSettings"
import TourReplayButton from "@/components/tutorial/TourReplayButton"
import TourList from "@/components/tutorial/TourList"

export const metadata: Metadata = {
  title: "Pengaturan",
  description:
    "Atur mode tampilan, gaya animasi, maskot, tutorial, dan bahasa Yas-Hub.",
}

const NAV = [
  { href: "#mode-tampilan", label: "Tampilan" },
  { href: "#gaya-animasi", label: "Animasi" },
  { href: "#maskot", label: "Maskot" },
  { href: "#tutorial", label: "Tutorial" },
  { href: "#bahasa", label: "Bahasa" },
]

export default function PengaturanPage() {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <header className="mb-6">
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

        <nav
          aria-label="Bagian pengaturan"
          className="mb-6 flex flex-wrap gap-2"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="yh-press rounded-full border border-[var(--yh-border-surface)] px-3 py-1 text-xs font-semibold text-[var(--yh-accent-text)] transition-colors hover:border-[var(--yh-accent)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="yh-stagger grid gap-5">
          <Reveal as="div" index={0}>
            <SettingsPanel
              id="mode-tampilan"
              title="Mode Tampilan"
              description="Pilih terang, gelap, atau ikuti preferensi perangkat."
              icon={<Palette className="h-4 w-4" />}
            >
              <ThemePreference />
            </SettingsPanel>
          </Reveal>

          <Reveal as="div" index={1}>
            <SettingsPanel
              id="gaya-animasi"
              title="Gaya Animasi"
              description="Pilih jenis dan kekuatan gerakan untuk transisi, kartu, dan daftar di seluruh Yas-Hub."
              icon={<Sparkles className="h-4 w-4" />}
            >
              <MotionPreference />
              <MotionIntensity />
            </SettingsPanel>
          </Reveal>

          <Reveal as="div" index={2}>
            <SettingsPanel
              id="maskot"
              title="Maskot"
              description="Atur maskot Live2D: tampil, suara, obrolan otomatis, dan ukuran."
              icon={<Bot className="h-4 w-4" />}
            >
              <MascotSettings />
            </SettingsPanel>
          </Reveal>

          <Reveal as="div" index={3}>
            <SettingsPanel
              id="tutorial"
              title="Tutorial"
              description="Putar ulang tur pengenalan atau tur tiap Mini App."
              icon={<GraduationCap className="h-4 w-4" />}
            >
              <TourReplayButton />
              <TourList />
            </SettingsPanel>
          </Reveal>

          <Reveal as="div" index={4}>
            <SettingsPanel
              id="bahasa"
              title="Bahasa"
              description="Pilih bahasa antarmuka Yas-Hub."
              icon={<Languages className="h-4 w-4" />}
            >
              <LanguageSwitcher />
            </SettingsPanel>
          </Reveal>

          <Reveal as="div" index={5}>
            <SettingsPanel
              id="kembalikan"
              title="Kembalikan ke Bawaan"
              description="Tema mengikuti sistem, gaya animasi Halus, kekuatan Sedang."
              icon={<RotateCcw className="h-4 w-4" />}
            >
              <ResetSettings />
            </SettingsPanel>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
