/**
 * URL kanonis situs.
 *
 * Domain sendiri (yas-hub.web.id) sudah aktif dan jadi alamat resmi. Env
 * NEXT_PUBLIC_SITE_URL masih bisa menimpanya, KECUALI kalau isinya subdomain
 * vercel.app lama — itu diabaikan supaya canonical, robots, sitemap, dan OG
 * tidak pernah menunjuk ke alamat sementara.
 */
export const PRODUCTION_SITE_URL = "https://yas-hub.web.id";

export function siteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (configured && !/\.vercel\.app$/i.test(configured)) return configured;
  if (
    process.env.VERCEL_ENV &&
    process.env.VERCEL_ENV !== "production" &&
    process.env.VERCEL_URL
  ) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return PRODUCTION_SITE_URL;
}
