import { NextRequest, NextResponse } from "next/server";

import { tursoListCatalog } from "@/lib/animehub/turso";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status") || "PLAYABLE";
    const cursorParam = url.searchParams.get("cursor");
    const pageSizeParam = url.searchParams.get("pageSize");

    if (!["PLAYABLE", "COMING_SOON"].includes(statusParam)) {
      return NextResponse.json(
        { error: "Status tidak valid" },
        { status: 400 }
      );
    }

    const result = await tursoListCatalog({
      publicationStatus: statusParam as "PLAYABLE" | "COMING_SOON",
      cursor: cursorParam,
      pageSize: pageSizeParam ? parseInt(pageSizeParam) : undefined,
    });

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Error fetching catalog:", error);
    return NextResponse.json(
      { error: "Gagal memuat katalog" },
      { status: 500 }
    );
  }
}
