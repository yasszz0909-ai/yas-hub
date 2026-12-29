import { NextRequest, NextResponse } from "next/server";

import { tursoIncrementAnimeView } from "@/lib/animehub/turso";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;
    if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
      return NextResponse.json({ error: "Slug tidak valid" }, { status: 400 });
    }

    const ok = await tursoIncrementAnimeView(slug);
    return NextResponse.json({ ok }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Error incrementing anime view:", error);
    return NextResponse.json({ error: "Gagal mencatat tayangan" }, { status: 500 });
  }
}
