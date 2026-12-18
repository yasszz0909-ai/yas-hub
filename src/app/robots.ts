import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/apps", "/apps/*"],
        disallow: ["/akun", "/admin", "/api", "/login", "/signup", "/verifikasi-email"],
      },
    ],
  }
}
