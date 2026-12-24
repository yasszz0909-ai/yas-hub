import { NextRequest, NextResponse } from "next/server";
import { checkAdminStatus } from "@/lib/admin-auth";
import { enforceRateLimit, readSafeJsonBody } from "@/lib/api-utils";
import { ADMIN_RATE_LIMIT } from "@/lib/rate-limit";
import { findSourceById, isDomainAllowed, isSafeVideoUrl } from "@/lib/anime-stream/sources-config";

export const dynamic = "force-dynamic";

/**
 * Uji coba sumber sebelum diaktifkan:
 * validasi protokol/domain, lalu cek respons HTTP (HEAD, fallback GET).
 */
export async function POST(request: NextRequest) {
  const adminCheck = await checkAdminStatus();
  if (!adminCheck.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const rateLimited = await enforceRateLimit(request, ADMIN_RATE_LIMIT, adminCheck.userId);
  if (rateLimited) return rateLimited;

  try {
    const parsed = await readSafeJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) return parsed.response;
    const url = typeof parsed.data.url === "string" ? parsed.data.url.trim() : "";
    const sourceId = typeof parsed.data.sourceId === "string" ? parsed.data.sourceId : "";

    if (!isSafeVideoUrl(url)) {
      return NextResponse.json({ ok: false, error: "URL tidak valid atau tidak aman." }, { status: 400 });
    }

    const source = sourceId ? findSourceById(sourceId) : undefined;
    if (source && !isDomainAllowed(url, source.hosts)) {
      return NextResponse.json(
        { ok: false, error: `Domain tidak termasuk daftar sumber ${source.name}.` },
        { status: 400 }
      );
    }

    const startedAt = Date.now();
    let status = 0;
    try {
      const head = await fetch(url, {
        method: "HEAD",
        redirect: "follow",
        signal: AbortSignal.timeout(8000),
      });
      status = head.status;
      if (status >= 400) {
        const get = await fetch(url, {
          method: "GET",
          headers: { Range: "bytes=0-1024" },
          redirect: "follow",
          signal: AbortSignal.timeout(8000),
        });
        status = get.status;
      }
    } catch {
      status = 0;
    }

    const latencyMs = Date.now() - startedAt;
    return NextResponse.json({
      ok: status > 0 && status < 400,
      status,
      latencyMs,
      checkedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Gagal menguji sumber." }, { status: 500 });
  }
}
