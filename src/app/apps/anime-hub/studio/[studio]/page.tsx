import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { loadSnapshotCatalog } from "@/lib/animehub/snapshot";
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry";
import { MiniAppShell } from "@/mini-apps/shell";

function decodeStudio(raw: string): string {
  try {
    return decodeURIComponent(raw).replace(/[-_]+/g, " ").trim();
  } catch {
    return raw.replace(/[-_]+/g, " ").trim();
  }
}

async function studioTitles(name: string) {
  const { items } = await loadSnapshotCatalog();
  const key = name.toLowerCase();
  return items
    .filter(
      (item) =>
        item.publicationStatus === "PLAYABLE" &&
        (item.studio ?? "").trim().toLowerCase() === key
    )
    .sort(
      (a, b) =>
        b.viewCount - a.viewCount ||
        b.updatedAt - a.updatedAt ||
        a.title.localeCompare(b.title)
    );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ studio: string }>;
}): Promise<Metadata> {
  const { studio } = await params;
  const name = decodeStudio(studio);
  return {
    title: `Studio ${name} — AnimeHub`,
    description: `Daftar anime dari studio ${name} yang bisa ditonton di AnimeHub.`,
    alternates: { canonical: `/apps/anime-hub/studio/${encodeURIComponent(name)}` },
  };
}

export default async function AnimeHubStudioPage({
  params,
}: {
  params: Promise<{ studio: string }>;
}) {
  const { studio } = await params;
  const name = decodeStudio(studio);
  if (!name) notFound();

  const app = await getDynamicMiniAppBySlug("anime-hub");
  if (!app || app.implementationStatus === "planned") notFound();
  if (!["active", "hidden"].includes(app.availabilityStatus)) notFound();

  const titles = await studioTitles(name);

  return (
    <MiniAppShell
      title={app.name}
      description={app.description}
      category={app.category}
      version={app.version}
      backHref="/apps/anime-hub"
      backLabel="AnimeHub"
      hideHeader
      hideFooter
    >
      <section
        aria-label={`Judul studio ${name}`}
        className="mx-auto w-full max-w-6xl px-4 py-8"
      >
        <h1 className="mb-1 text-xl font-semibold text-white">Studio {name}</h1>
        <p className="mb-4 text-sm text-white/60">
          {titles.length} judul bisa ditonton
        </p>
        {titles.length === 0 ? (
          <p className="text-sm text-white/60">
            Belum ada judul PLAYABLE dari studio ini.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {titles.slice(0, 120).map((item) => (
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
        )}
      </section>
    </MiniAppShell>
  );
}
