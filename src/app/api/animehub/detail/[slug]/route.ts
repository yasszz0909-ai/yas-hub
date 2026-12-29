import { NextRequest, NextResponse } from "next/server";

import { tursoGetAnimeDetail } from "@/lib/animehub/turso";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { slug } = await params;

    const result = await tursoGetAnimeDetail(slug);

    if (!result) {
      return NextResponse.json(
        { error: "Anime tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error fetching anime detail:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail anime" },
      { status: 500 }
    );
  }
}
