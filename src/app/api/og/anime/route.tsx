import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

/** Kartu pratinjau Open Graph untuk judul AnimeHub. */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "AnimeHub").slice(0, 120);
  const subtitle = (searchParams.get("subtitle") || "Tonton streaming anime di Yas-Hub").slice(0, 140);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0f172a 0%, #134e4a 55%, #14b8a6 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 64,
              height: 64,
              borderRadius: 18,
              background: "rgba(255,255,255,0.14)",
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            AH
          </div>
          <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: 1 }}>Yas-Hub · AnimeHub</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
          <div style={{ fontSize: 30, color: "rgba(248,250,252,0.82)" }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "rgba(248,250,252,0.7)" }}>
          <span>Satu Hub, Banyak Dunia</span>
          <span>yashub</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
