import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_TEXT = 600;
const CHUNK = 190;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/** Pecah teks panjang menjadi potongan pendek pada batas kata. */
function chunkText(input: string): string[] {
  const words = input.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > CHUNK && current) {
      chunks.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);
  return chunks.slice(0, 6);
}

async function fetchChunk(text: string, lang: string): Promise<ArrayBuffer | null> {
  const url =
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob` +
    `&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://translate.google.com/" },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.startsWith("audio/")) return null;
    return await response.arrayBuffer();
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const text = (request.nextUrl.searchParams.get("text") ?? "").trim().slice(0, MAX_TEXT);
  const lang = (request.nextUrl.searchParams.get("lang") ?? "id").replace(/[^A-Za-z-]/g, "") || "id";
  if (!text) {
    return NextResponse.json({ error: "Teks narasi kosong." }, { status: 400 });
  }

  const chunks = chunkText(text);
  const buffers: Uint8Array[] = [];
  for (const chunk of chunks) {
    const part = await fetchChunk(chunk, lang);
    if (!part || part.byteLength === 0) {
      return NextResponse.json({ error: "Narasi tidak tersedia." }, { status: 502 });
    }
    buffers.push(new Uint8Array(part));
  }

  const total = buffers.reduce((sum, part) => sum + part.byteLength, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const part of buffers) {
    merged.set(part, offset);
    offset += part.byteLength;
  }

  return new NextResponse(merged, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "public, max-age=3600",
      "Content-Length": String(total),
    },
  });
}
