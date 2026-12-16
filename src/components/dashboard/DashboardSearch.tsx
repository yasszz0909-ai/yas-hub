"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  createCatalogHref,
  type CatalogSearchParams,
} from "@/components/dashboard/catalog-search-params"

export default function DashboardSearch({
  initialQ,
  initialCategory,
  pathname,
  searchParams,
}: {
  initialQ: string
  initialCategory: string
  pathname: "/" | "/apps"
  searchParams: CatalogSearchParams
}) {
  const router = useRouter()
  const [query, setQuery] = useState(initialQ)

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const normalizedQuery = query.trim()
    setQuery(normalizedQuery)
    router.replace(
      createCatalogHref(
        pathname,
        searchParams,
        normalizedQuery,
        initialCategory
      ),
      { scroll: false }
    )
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <form onSubmit={handleSearchSubmit} className="relative" role="search">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--yh-text-muted)]"
        >
          <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" />
          <path
            d="M21 21l-4.35-4.35"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <input
          type="search"
          aria-label="Cari mini-app"
          placeholder="Cari mini-app..."
          value={query}
          onChange={handleSearchChange}
          className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-3.5 pl-12 pr-11 text-base text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] transition-colors duration-[var(--yh-duration)] focus:border-[var(--yh-input-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--yh-accent-soft)]"
        />
        {query && (
          <button
            type="button"
            aria-label="Hapus pencarian"
            onClick={() => {
              setQuery("")
              router.replace(
                createCatalogHref(
                  pathname,
                  searchParams,
                  "",
                  initialCategory
                ),
                { scroll: false }
              )
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-lg text-[var(--yh-text-secondary)] transition-colors hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            ×
          </button>
        )}
      </form>
    </div>
  )
}
