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
    const playableItems = items.filter(
      (item) => item.publicationStatus === "PLAYABLE"
    );
    if (playableItems.length === 0) return null;

    const playable = [...playableItems]
      .sort(
        (a, b) =>
          b.viewCount - a.viewCount || b.updatedAt - a.updatedAt
      )
      .slice(0, 24);

    const studioCounts = new Map<string, number>();
    for (const item of playableItems) {
      const name = (item.studio ?? "").trim();
      if (!name) continue;
      studioCounts.set(name, (studioCounts.get(name) ?? 0) + 1);
    }
    const studios = [...studioCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12)
      .map(([name, count]) => ({ name, count }));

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
        {studios.length > 0 && (
          <>
            <h2 className="mb-3 mt-8 text-lg font-semibold text-white">
              Studio populer
            </h2>
            <ul className="flex flex-wrap gap-2">
              {studios.map((studio) => (
                <li key={studio.name}>
                  <Link
                    href={`/apps/anime-hub/studio/${encodeURIComponent(studio.name)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-white/80 hover:border-teal-400/50 hover:text-white"
                  >
                    {studio.name}
                    <span className="text-white/40">{studio.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    );
  } catch {
    return null;
  }
}
