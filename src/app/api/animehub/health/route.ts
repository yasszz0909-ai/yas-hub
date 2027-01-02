import { NextResponse } from "next/server";

import { loadSnapshotCatalog } from "@/lib/animehub/snapshot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface AnimeDataStatusReport {
  generatedAt?: string;
  publication?: Record<string, number>;
  streamStats?:
    | { total?: number; active?: number; stale?: number }
    | Array<{ total?: number; active?: number; stale?: number }>;
  streamCoverage?:
    | { episodes_with_stream?: number }
    | Array<{ episodes_with_stream?: number }>;
  autopilot?: {
    lastRunAt?: string;
    lastHealth?: string;
    lastPlayable?: number;
    lastPlayableAt?: string;
  };
}

const REPORT_BASE =
  "https://raw.githubusercontent.com/yasszz0909-ai/AnimeData";

async function fetchReport<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${REPORT_BASE}/${path}`, {
      next: { revalidate: 300 },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Health publik dari sumber data yang benar-benar dipakai UI: snapshot
 * AnimeData (katalog) + laporan status/autopilot. Supabase lama tidak lagi
 * menjadi sumber kebenaran karena tidak diperbarui pipeline.
 */
export async function GET() {
  try {
    const [catalog, status, autopilot] = await Promise.all([
      loadSnapshotCatalog(),
      fetchReport<AnimeDataStatusReport>(
        "reports/status/animehub-status.json"
      ),
      fetchReport<AnimeDataStatusReport["autopilot"]>(
        "reports/autopilot/state.json"
      ),
    ]);

    const counts = { total: 0, playable: 0, hidden: 0, comingSoon: 0 };
    for (const item of catalog.items) {
      counts.total += 1;
      if (item.publicationStatus === "PLAYABLE") counts.playable += 1;
      else if (item.publicationStatus === "COMING_SOON")
        counts.comingSoon += 1;
      else if (item.publicationStatus === "HIDDEN") counts.hidden += 1;
    }

    // Snapshot hanya memuat judul yang tampil (PLAYABLE/COMING_SOON), jadi
    // jumlah HIDDEN dan total katalog diambil dari laporan status AnimeData
    // agar health tidak melaporkan 0 hidden.
    const published = status?.publication;
    if (published) {
      counts.playable = published.PLAYABLE ?? counts.playable;
      counts.comingSoon = published.COMING_SOON ?? counts.comingSoon;
      counts.hidden = published.HIDDEN ?? counts.hidden;
      counts.total = counts.playable + counts.comingSoon + counts.hidden;
    }

    return NextResponse.json(
      {
        ok: true,
        generatedAt: new Date().toISOString(),
        deployedCommit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
        source: "animedata-snapshot",
        snapshot: { version: catalog.version },
        statusGeneratedAt: status?.generatedAt ?? null,
        catalog: counts,
        streams: {
          total:
            (Array.isArray(status?.streamStats)
              ? status?.streamStats[0]?.total
              : status?.streamStats?.total) ?? null,
          active:
            (Array.isArray(status?.streamStats)
              ? status?.streamStats[0]?.active
              : status?.streamStats?.active) ?? null,
          stale:
            (Array.isArray(status?.streamStats)
              ? status?.streamStats[0]?.stale
              : status?.streamStats?.stale) ?? null,
          episodesWithStream:
            (Array.isArray(status?.streamCoverage)
              ? status?.streamCoverage[0]?.episodes_with_stream
              : status?.streamCoverage?.episodes_with_stream) ?? null,
        },
        maintenance: {
          lastRunAt: autopilot?.lastRunAt ?? null,
          health: autopilot?.lastHealth ?? null,
          lastPlayable: autopilot?.lastPlayable ?? null,
          lastPlayableAt: autopilot?.lastPlayableAt ?? null,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Status AnimeHub belum dapat dimuat." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
