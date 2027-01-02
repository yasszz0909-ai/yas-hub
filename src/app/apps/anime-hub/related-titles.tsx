import Link from "next/link";

import {
  loadSnapshotCatalog,
  snapshotDetail,
} from "@/lib/animehub/snapshot";

/**
 * Judul terkait yang dirender di server pada halaman watch.
 *
 * Halaman watch sebelumnya hanya memuat metadata; bagian ini menambah
 * tautan internal nyata (genre sama, lalu paling sering dilihat) sehingga
 * perayap dan pengunjung bisa menyusuri katalog tanpa JavaScript.
 */
export default async function AnimeHubRelatedTitles({
  slug,
}: {
  slug: string;
}) {
  try {
    const detail = await snapshotDetail(slug).catch(() => null);
    const wanted = new Set(
      (detail?.anime.genres ?? [])
        .map((genre) => genre.trim().toLowerCase())
        .filter(Boolean)
    );
    if (wanted.size === 0) return null;

    const { items } = await loadSnapshotCatalog();
    const related = items
      .filter(
        (item) =>
          item.slug !== slug && item.publicationStatus === "PLAYABLE"
      )
      .map((item) => ({
        item,
        shared: (item.genres ?? []).filter((genre) =>
          wanted.has(genre.trim().toLowerCase())
        ).length,
      }))
      .filter((entry) => entry.shared > 0)
      .sort(
        (a, b) =>
          b.shared - a.shared ||
          b.item.viewCount - a.item.viewCount ||
          b.item.updatedAt - a.item.updatedAt
      )
      .slice(0, 12);

    if (related.length === 0) return null;

    return (
      <section
        aria-label="Judul terkait"
        className="mx-auto w-full max-w-6xl px-4 pb-12 pt-4"
      >
        <h2 className="mb-3 text-lg font-semibold text-white">
          Judul terkait
        </h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {related.map(({ item }) => (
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
