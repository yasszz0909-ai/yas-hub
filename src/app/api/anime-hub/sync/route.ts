import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";
import { runCatalogSyncAndMerge } from "@/mini-apps/anime-hub/catalog/catalog-sync";
import { SOURCE_DIRECTORY } from "@/mini-apps/anime-hub/catalog/source-directory";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Admin-only AnimeHub catalog sync status/run.
 *
 * GET: reports sync configuration status (never leaks the key).
 * POST: runs a full YouTube Data API sync. Without a configured server-only
 * YOUTUBE_API_KEY this responds 503 and changes nothing.
 *
 * NOTE: results are returned to the admin; persisting them to
 * source-directory.json happens in a follow-up write step once approved.
 */
export async function GET(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rateLimitResponse = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimitResponse) return rateLimitResponse;

  const configured = isSyncKeyConfigured();
  return NextResponse.json({
    data: {
      configured,
      keyEnvVars: ["YOUTUBE_API_KEY", "YOUTUBE_DATA_API_KEY"],
      currentDirectorySize: SOURCE_DIRECTORY.length,
      note: configured
        ? "Key tersedia. Sinkronisasi penuh dapat dijalankan via POST."
        : "Key belum tersedia. Sinkronisasi penuh butuh YOUTUBE_API_KEY di environment server (server-only, jangan prefix NEXT_PUBLIC_).",
    },
  });
}

export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rateLimitResponse = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimitResponse) return rateLimitResponse;

  const configured = isSyncKeyConfigured();
  if (!configured) {
    return NextResponse.json(
      {
        error:
          "YOUTUBE_API_KEY belum dikonfigurasi. Sinkronisasi tidak dijalankan dan data yang ada tidak diubah.",
      },
      { status: 503 }
    );
  }

  try {
    const result = await runCatalogSyncAndMerge(SOURCE_DIRECTORY);
    if (!result.summary.ok) {
      return NextResponse.json(
        { error: "Sinkronisasi gagal untuk semua kanal; data yang ada tidak diubah.", summary: result.summary },
        { status: 502 }
      );
    }
    return NextResponse.json({ data: result.summary, directorySize: result.directory.length });
  } catch (error) {
    console.error("Unexpected error in POST /api/anime-hub/sync:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function isSyncKeyConfigured(): boolean {
  return Boolean(process.env.YOUTUBE_API_KEY || process.env.YOUTUBE_DATA_API_KEY);
}
