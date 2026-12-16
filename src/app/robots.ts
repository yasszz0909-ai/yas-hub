import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/apps", "/apps/*"],
        disallow: ["/akun", "/login", "/signup", "/verifikasi-email"],
      },
    ],
  }
}
