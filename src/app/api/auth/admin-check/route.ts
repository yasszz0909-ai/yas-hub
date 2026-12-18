import { NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";

export async function GET() {
  const adminCheck = await checkAdminStatus();
  return NextResponse.json({ isAdmin: adminCheck.isAdmin });
}