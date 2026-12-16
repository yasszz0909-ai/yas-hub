import MiniAppCatalog from "@/components/dashboard/MiniAppCatalog"
import type { CatalogSearchParams } from "@/components/dashboard/catalog-search-params"

export default async function AppsPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>
}) {
  const params = await searchParams

  return (
    <MiniAppCatalog
      title="Semua Mini-App"
      description="Jelajahi seluruh mini-app yang tersedia di Yas-Hub. Setiap mini-app dapat diakses secara independen dari dashboard."
      pathname="/apps"
      searchParams={params}
    />
  )
}
