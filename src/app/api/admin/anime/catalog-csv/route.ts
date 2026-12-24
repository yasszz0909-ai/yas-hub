import { NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { PLAYABLE_CATALOG } from "@/mini-apps/anime-hub/catalog/streaming-sources";
import { escapeCsvCell } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

/** Ekspor katalog AnimeHub ke CSV untuk analisis. */
export async function GET() {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const header = [
    "anime_id",
    "meta_provider",
    "stream_provider",
    "source_label",
    "quality",
    "verification_status",
    "embedding_status",
    "source_url",
  ];
  const lines = [header.map(escapeCsvCell).join(",")];

  for (const entry of PLAYABLE_CATALOG) {
    for (const source of entry.sources) {
      const raw = source as any;
      lines.push(
        [
          entry.animeId,
          entry.provider,
          source.provider,
          source.label,
          source.maxQuality ?? "",
          source.verificationStatus ?? "",
          source.embeddingStatus ?? "",
          raw.sourceUrl ?? raw.videoUrl ?? raw.manifestUrl ?? "",
        ]
          .map(escapeCsvCell)
          .join(",")
      );
    }
  }

  return new NextResponse(`\uFEFF${lines.join("\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="animehub-catalog-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
