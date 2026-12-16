import type { Metadata } from "next"
import AppearanceStudio from "@/components/settings/AppearanceStudio"

export const metadata: Metadata = {
  title: "Pengaturan & Appearance Studio",
  description:
    "Sesuaikan gaya visual, mode warna, aksen, kepadatan, dan animasi Yas-Hub.",
}

export default function PengaturanPage() {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
            Yas-Hub Appearance Studio
          </p>
          <h1 className="mb-2 text-3xl font-bold text-[var(--yh-text-primary)] sm:text-4xl">
            Pengaturan Tampilan
          </h1>
          <p className="max-w-2xl text-[var(--yh-text-secondary)]">
            Atur gaya antarmuka, mode warna, warna aksen, kepadatan, dan animasi
            Yas-Hub. Preferensi disimpan secara lokal di browser Anda.
          </p>
        </header>

        <AppearanceStudio />
      </div>
    </section>
  )
}
