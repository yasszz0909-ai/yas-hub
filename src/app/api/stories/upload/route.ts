import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { enforceRateLimit } from "@/lib/api-utils";
import { USER_MUTATION_RATE_LIMIT } from "@/lib/rate-limit";

const MAX_BYTES = 100 * 1024 * 1024; // 100 MB

// Retention per provider (best-effort; host may delete earlier):
// - catbox.moe: anonymous ~2 years without access; account uploads are permanent (set CATBOX_USERHASH).
// - 0x0.st: size-based, 30 days (512 MiB) to ~1 year (<1 MiB); expires=0 requests max retention.
// - sto.care: 1-7 days selectable via Max-Days header (we request 7, the maximum).
// URLs are not permanent; clients should re-upload if a story media link expires.

interface UploadResult {
  url: string;
  provider: string;
}

async function uploadToZeroX(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  // Request the maximum retention (size-based, up to ~1 year).
  form.append("expires", "0");
  const res = await fetch("https://0x0.st", { method: "POST", body: form });
  const text = (await res.text()).trim();
  if (!res.ok || !/^https?:\/\//i.test(text)) throw new Error(text || "0x0.st gagal");
  return text;
}

async function uploadToCatbox(file: File): Promise<string> {
  const form = new FormData();
  form.append("reqtype", "fileupload");
  const userhash = process.env.CATBOX_USERHASH;
  if (userhash) form.append("userhash", userhash);
  form.append("fileToUpload", file);
  const res = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: form });
  const text = (await res.text()).trim();
  if (!res.ok || !/^https?:\/\//i.test(text)) throw new Error(text || "catbox gagal");
  return text;
}

async function uploadToStoCare(file: File): Promise<string> {
  const res = await fetch(`https://ul.sto.care/${encodeURIComponent(file.name || "file")}`, {
    method: "PUT",
    body: file,
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      // sto.care supports 1-7 days; request the maximum (7).
      "Max-Days": "7",
    },
  });
  const text = (await res.text()).trim();
  if (!res.ok) throw new Error(text || "sto.care gagal");
  try {
    const json = JSON.parse(text) as { url?: string };
    if (json.url && /^https?:\/\//i.test(json.url)) return json.url;
  } catch {
    if (/^https?:\/\//i.test(text)) return text;
  }
  throw new Error("sto.care: URL tidak valid");
}

// Prefer the provider with the longest retention when credentials are available.
const PROVIDERS: { name: string; fn: (f: File) => Promise<string> }[] =
  process.env.CATBOX_USERHASH
    ? [
        { name: "catbox.moe", fn: uploadToCatbox },
        { name: "0x0.st", fn: uploadToZeroX },
        { name: "sto.care", fn: uploadToStoCare },
      ]
    : [
        { name: "0x0.st", fn: uploadToZeroX },
        { name: "catbox.moe", fn: uploadToCatbox },
        { name: "sto.care", fn: uploadToStoCare },
      ];

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi" }, { status: 503 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

    const rateLimited = await enforceRateLimit(request, USER_MUTATION_RATE_LIMIT, user.id);
    if (rateLimited) return rateLimited;

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Ukuran file maksimal 100 MB" }, { status: 400 });
    }
    const mime = file.type || "";
    const isImage = mime.startsWith("image/");
    const isVideo = mime.startsWith("video/");
    if (!isImage && !isVideo) {
      return NextResponse.json({ error: "Hanya file gambar atau video yang didukung" }, { status: 400 });
    }

    const errors: string[] = [];
    for (const provider of PROVIDERS) {
      try {
        const url = await provider.fn(file);
        return NextResponse.json({
          url,
          publicId: null,
          mediaType: isVideo ? "video" : "image",
          bytes: file.size,
          provider: provider.name,
        });
      } catch (e) {
        errors.push(`${provider.name}: ${e instanceof Error ? e.message : "gagal"}`);
      }
    }

    return NextResponse.json(
      { error: `Semua penyedia gagal. ${errors.join(" | ")}` },
      { status: 502 }
    );
  } catch {
    return NextResponse.json({ error: "Kesalahan server internal" }, { status: 500 });
  }
}
