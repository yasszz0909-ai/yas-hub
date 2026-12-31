import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Proxy gambar VidMaker ke Pollinations (gratis, tanpa API key).
 * Menghindari masalah CORS saat kanvas mengambil gambar dari domain lain.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const prompt = searchParams.get("prompt")?.trim() ?? "";
  if (!prompt) {
    return Response.json({ error: "Parameter prompt wajib diisi." }, { status: 400 });
  }

  const clamp = (value: string | null, fallback: number, min: number, max: number) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, Math.round(parsed)));
  };

  const width = clamp(searchParams.get("width"), 720, 256, 1280);
  const height = clamp(searchParams.get("height"), 1280, 256, 1280);
  const seed = clamp(searchParams.get("seed"), 1, 1, 1_000_000_000);

  const params = new URLSearchParams({
    width: String(width),
    height: String(height),
    seed: String(seed),
    nologo: "true",
  });

  try {
    const upstream = await fetch(
      `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params.toString()}`,
      {
        headers: { Accept: "image/*" },
        signal: AbortSignal.timeout(55_000),
      }
    );
    if (!upstream.ok) {
      return Response.json(
        { error: `Pembuat gambar menolak permintaan (${upstream.status}).` },
        { status: 502 }
      );
    }
    const buffer = await upstream.arrayBuffer();
    const contentType = upstream.headers.get("content-type") ?? "image/jpeg";
    return new Response(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? `Gagal menghubungi pembuat gambar: ${error.message}`
            : "Gagal menghubungi pembuat gambar.",
      },
      { status: 502 }
    );
  }
}
