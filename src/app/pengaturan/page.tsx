import type { Metadata } from "next"
import SkinSettingsTabs from "@/components/skins/SkinSettingsTabs"
import LanguageSwitcher from "@/components/Common/LanguageSwitcher"
import MascotSettings from "@/components/settings/MascotSettings"

export const metadata: Metadata = {
  title: "Pengaturan & Multi-Skin Style UI",
  description:
    "Ganti gaya visual seluruh aplikasi dengan 6 preset desain, font, warna, dan bentuk kartu secara instan.",
}

export default function PengaturanPage() {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <p className="ui-muted mb-2 text-xs font-semibold">
            Yas-Hub Design System
          </p>
          <h1 className="ui-heading mb-2 text-3xl font-bold sm:text-4xl">
            Pengaturan Tampilan
          </h1>
          <p className="ui-muted max-w-2xl">
            Ubah total nuansa visual aplikasi melalui 6 preset Style UI atau
            sesuaikan parameter lanjutan. Pilihan tersimpan otomatis di browser
            Anda.
          </p>
        </header>

        <div className="mb-6">
          <LanguageSwitcher />
        </div>
        <div className="mb-6">
          <MascotSettings />
        </div>
        <SkinSettingsTabs />
      </div>
    </section>
  )
}
