import { NextRequest, NextResponse } from "next/server";

import { snapshotDetail } from "@/lib/animehub/snapshot";
import {
  tursoGetAnimeDetail,
  type TursoCatalogDetail,
} from "@/lib/animehub/turso";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

const DETAIL_CACHE_TTL_MS = 60_000;
const DETAIL_CACHE_MAX = 200;
const detailCache = new Map<string, { at: number; value: TursoCatalogDetail }>();

async function loadDetail(slug: string): Promise<TursoCatalogDetail | null> {
  const cached = detailCache.get(slug);
  if (cached && Date.now() - cached.at < DETAIL_CACHE_TTL_MS) return cached.value;

  const fromSnapshot = await snapshotDetail(slug);
  const result: TursoCatalogDetail | null =
    fromSnapshot ?? (await tursoGetAnimeDetail(slug));

  if (result) {
    detailCache.set(slug, { at: Date.now(), value: result });
    if (detailCache.size > DETAIL_CACHE_MAX) {
      const oldest = detailCache.keys().next().value;
      if (oldest) detailCache.delete(oldest);
    }
  }
  return result;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { slug } = await params;

    const result = await loadDetail(slug);

    if (!result) {
      return NextResponse.json(
        { error: "Anime tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("Error fetching anime detail:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail anime" },
      { status: 500 }
    );
  }
}
