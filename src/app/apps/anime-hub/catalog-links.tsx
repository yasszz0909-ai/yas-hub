import Link from "next/link";

import { loadSnapshotCatalog } from "@/lib/animehub/snapshot";

/**
 * Tautan katalog yang dirender di server.
 *
 * Aplikasi AnimeHub adalah komponen klien sehingga HTML awalnya kosong.
 * Bagian ini memberi mesin pencari (dan pengunjung tanpa JavaScript) daftar
 * tautan nyata ke halaman watch, sekaligus mempercepat penemuan halaman baru.
 */
export default async function AnimeHubCatalogLinks() {
  try {
    const { items } = await loadSnapshotCatalog();
    const playable = items
      .filter((item) => item.publicationStatus === "PLAYABLE")
      .sort(
        (a, b) =>
          b.viewCount - a.viewCount || b.updatedAt - a.updatedAt
      )
      .slice(0, 24);
    if (playable.length === 0) return null;

    return (
      <section
        aria-label="Katalog pilihan AnimeHub"
        className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6"
      >
        <h2 className="mb-3 text-lg font-semibold text-white">
          Katalog pilihan
        </h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {playable.map((item) => (
            <li key={item.id}>
              <Link
                href={`/apps/anime-hub/watch/${item.slug}`}
                className="block truncate rounded-lg border border-white/10 px-3 py-2 text-sm text-white/80 hover:border-teal-400/50 hover:text-white"
              >
                {item.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  } catch {
    return null;
  }
}
