import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site-url"

function baseUrl(): string {
  return siteUrl()
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/apps", "/apps/*"],
        disallow: ["/akun", "/admin", "/api", "/login", "/signup", "/verifikasi-email"],
      },
    ],
    sitemap: `${baseUrl()}/sitemap.xml`,
    host: baseUrl(),
  }
}
