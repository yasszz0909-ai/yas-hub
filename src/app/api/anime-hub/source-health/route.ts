import { NextResponse } from "next/server";
import {
  hydrateSourceHealth,
  listSourceHealth,
} from "@/lib/anime-stream/source-health";

export const dynamic = "force-dynamic";

/** Telemetri kesehatan sumber stream (in-memory + hasil muat dari database). */
export async function GET() {
  await hydrateSourceHealth();
  return NextResponse.json({ health: listSourceHealth() });
}
