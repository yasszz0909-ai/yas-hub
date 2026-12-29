import { NextRequest, NextResponse } from "next/server";

import { tursoSearchCatalog } from "@/lib/animehub/turso";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("q") || "";
    const statusParam = url.searchParams.get("status") || "PLAYABLE";
    const limitParam = url.searchParams.get("limit");

    if (q.trim().length === 0) {
      return NextResponse.json({ items: [], version: 0 });
    }

    const result = await tursoSearchCatalog({
      text: q,
      publicationStatus: statusParam as "PLAYABLE" | "COMING_SOON",
      limit: limitParam ? parseInt(limitParam) : undefined,
    });

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error searching catalog:", error);
    return NextResponse.json(
      { error: "Gagal mencari katalog" },
      { status: 500 }
    );
  }
}
