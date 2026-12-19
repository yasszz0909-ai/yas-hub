import { NextResponse } from "next/server";
import { checkDeveloperStatus } from "@/lib/developer-auth";

export async function GET() {
  const result = await checkDeveloperStatus();
  return NextResponse.json({
    isDeveloper: result.isDeveloper,
    verificationStatus: result.verificationStatus,
    schemaReady: result.schemaReady,
  });
}
