import Link from "next/link"
import { redirect } from "next/navigation"
import SectionTitle from "@/components/Common/SectionTitle"
import DashboardSearch from "@/components/dashboard/DashboardSearch"
import EmptyState from "@/components/dashboard/EmptyState"
import MiniAppCard from "@/components/dashboard/MiniAppCard"
import {
  createCatalogHref,
  getSearchParamValue,
  type CatalogSearchParams,
} from "@/components/dashboard/catalog-search-params"
import {
  getDynamicAvailableMiniApps,
  getDynamicAvailableMiniAppsByCategory,
  searchDynamicAvailableMiniApps,
  searchDynamicAvailableMiniAppsByCategory,
  getDynamicMiniAppCategories,
  getRoute,
} from "@/mini-apps/dynamic-registry"
import { MINIAPP_CATEGORIES } from "@/mini-apps/constants"

type MiniAppCatalogProps = {
  title: string
  description: string
  pathname: "/" | "/apps"
  searchParams: CatalogSearchParams
}

export default async function MiniAppCatalog({
  title,
  description,
  pathname,
  searchParams,
}: MiniAppCatalogProps) {
  const rawQuery = getSearchParamValue(searchParams.q)
  const query = rawQuery.trim()
  const requestedCategory = getSearchParamValue(searchParams.category)
  const dynamicCategories = await getDynamicMiniAppCategories()
  const category = dynamicCategories.includes(requestedCategory)
    ? requestedCategory
    : "Semua"
  const shouldNormalizeUrl =
    Array.isArray(searchParams.q) ||
    Array.isArray(searchParams.category) ||
    (searchParams.q !== undefined && (!query || rawQuery !== query)) ||
    (searchParams.category !== undefined &&
      (requestedCategory !== category || category === "Semua"))

  if (shouldNormalizeUrl) {
    redirect(createCatalogHref(pathname, searchParams, query, category))
  }

  const availableApps = await getDynamicAvailableMiniApps()
  const hasApps = availableApps.length > 0

  const categoryFiltered =
    category && category !== "Semua"
      ? await searchDynamicAvailableMiniAppsByCategory(category, query)
      : await searchDynamicAvailableMiniApps(query)

  return (
    <section className="min-h-screen pb-24 pt-8 md:pb-32 lg:pt-10">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <SectionTitle
            title={title}
            paragraph={description}
            center
            width="680px"
            mb="24px"
            as="h1"
          />
        </div>

        <div className="mb-8">
          <DashboardSearch
            key={JSON.stringify([query, category])}
            initialQ={query}
            initialCategory={category}
            pathname={pathname}
            searchParams={searchParams}
          />
        </div>

        <nav
          aria-label="Filter kategori MiniApp"
          className="mb-10 flex flex-wrap justify-center gap-2.5"
        >
          {MINIAPP_CATEGORIES.map((cat) => {
            const isActive = cat === category

            return (
              <Link
                key={cat}
                href={createCatalogHref(pathname, searchParams, query, cat)}
                className={`rounded-[var(--yh-radius-pill)] border px-5 py-2 text-sm font-medium transition-colors duration-[var(--yh-duration)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] ${
                  isActive
                    ? "border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                    : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                {cat}
              </Link>
            )
          })}
          <Link
            key="semua"
            href={createCatalogHref(pathname, searchParams, query, "Semua")}
            className={`rounded-[var(--yh-radius-pill)] border px-5 py-2 text-sm font-medium transition-colors duration-[var(--yh-duration)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] ${
              category === "Semua"
                ? "border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            }`}
            aria-current={category === "Semua" ? "page" : undefined}
          >
            Semua
          </Link>
        </nav>

        <div className="grid grid-cols-1 gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-3">
          {categoryFiltered.length > 0 ? (
            categoryFiltered.map((app) => (
              <MiniAppCard key={app.id} app={app} route={getRoute(app.slug)} />
            ))
          ) : (
            <EmptyState
              searchQuery={query}
              selectedCategory={category}
              hasApps={hasApps}
              resetHref={createCatalogHref(
                pathname,
                searchParams,
                "",
                "Semua"
              )}
              resetLabel="Reset pencarian dan filter"
            />
          )}
        </div>
      </div>
    </section>
  )
}