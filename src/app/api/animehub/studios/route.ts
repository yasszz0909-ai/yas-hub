import { NextResponse } from "next/server";

import { loadSnapshotCatalog } from "@/lib/animehub/snapshot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Daftar studio yang punya judul PLAYABLE, terurut dari yang terbanyak.
 * Dipakai pemilih filter studio di halaman AnimeHub.
 */
export async function GET() {
  try {
    const { items } = await loadSnapshotCatalog();
    const counts = new Map<string, number>();
    for (const item of items) {
      if (item.publicationStatus !== "PLAYABLE") continue;
      const studio = (item.studio ?? "").trim();
      if (!studio) continue;
      counts.set(studio, (counts.get(studio) ?? 0) + 1);
    }
    const studios = [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 80);

    return NextResponse.json(
      { studios },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("Error loading studios:", error);
    return NextResponse.json({ error: "Gagal memuat studio" }, { status: 500 });
  }
}
