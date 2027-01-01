import { ImageResponse } from "next/og"
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry"

export const alt = "Mini-app Yas-Hub"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const app = await getDynamicMiniAppBySlug(slug)
  const name = app?.name ?? "Yas-Hub"
  const description = (app?.description ?? "Mini-app gratis di Yas-Hub.").slice(0, 150)
  const category = app?.category ?? "Mini-app"

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: 64,
          background: "linear-gradient(135deg, #0f172a 0%, #134e4a 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 1, opacity: 0.8 }}>
          Yas-Hub · {category}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>
            {name}
          </div>
          <div style={{ display: "flex", fontSize: 30, opacity: 0.85, lineHeight: 1.4 }}>
            {description}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 24, opacity: 0.7 }}>
          yas-hub-two.vercel.app/apps/{slug}
        </div>
      </div>
    ),
    { ...size }
  )
}
