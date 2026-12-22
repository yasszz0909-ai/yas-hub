import type { Metadata } from "next";
import MascotSettings from "@/components/mascot/MascotSettings";

export const metadata: Metadata = {
  title: "Pengaturan Maskot",
  description: "Pilih karakter maskot dan atur tampilannya.",
};

export default function MaskotPage() {
  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <p className="ui-muted mb-2 text-xs font-semibold">Yas-Hub</p>
          <h1 className="ui-heading mb-2 text-3xl font-bold sm:text-4xl">
            Pengaturan Maskot
          </h1>
          <p className="ui-muted max-w-2xl">
            Pilih karakter maskot yang ditampilkan di sudut layar dan atur
            visibilitasnya. Pilihan tersimpan di browser Anda.
          </p>
        </header>
        <MascotSettings />
      </div>
    </section>
  );
}
