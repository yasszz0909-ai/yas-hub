import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Relay pengambilan halaman untuk kolektor AnimeData. Hanya host sumber
 * AnimeHub yang diizinkan, sehingga tidak bisa dipakai sebagai proxy bebas.
 */
const ALLOWED_HOSTS = ["otakudesu.host", "kuronime.sbs", "kuramanime.bet"];

function isAllowed(target: URL): boolean {
  if (target.protocol !== "https:") return false;
  return ALLOWED_HOSTS.some(
    (host) => target.hostname === host || target.hostname.endsWith(`.${host}`)
  );
}

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("url");
  if (!raw) {
    return NextResponse.json({ ok: false, error: "url wajib diisi" }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return NextResponse.json({ ok: false, error: "url tidak valid" }, { status: 400 });
  }
  if (!isAllowed(target)) {
    return NextResponse.json({ ok: false, error: "host tidak diizinkan" }, { status: 403 });
  }

  try {
    const response = await fetch(target, {
      redirect: "follow",
      headers: {
        "user-agent": BROWSER_UA,
        accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        "accept-language": "id-ID,id;q=0.9,en;q=0.8",
        ...(request.headers.get("x-relay-referer")
          ? { referer: request.headers.get("x-relay-referer") as string }
          : {}),
      },
    });
    const body = await response.arrayBuffer();
    return new NextResponse(body, {
      status: response.status,
      headers: {
        "content-type": response.headers.get("content-type") ?? "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-relay-status": String(response.status),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "gagal mengambil halaman" },
      { status: 502 }
    );
  }
}
