import { NextResponse } from "next/server";

import { snapshotSchedule } from "@/lib/animehub/snapshot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const schedule = await snapshotSchedule();
    return NextResponse.json(schedule, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
    });
  } catch (error) {
    console.error("Error loading schedule:", error);
    return NextResponse.json({ error: "Gagal memuat jadwal rilis" }, { status: 500 });
  }
}
