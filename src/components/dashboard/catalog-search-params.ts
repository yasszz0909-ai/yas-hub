export type CatalogSearchParams = Record<
  string,
  string | string[] | undefined
>

export function getSearchParamValue(
  value: string | string[] | undefined
): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? ""
}

export function createCatalogHref(
  pathname: "/" | "/apps",
  currentParams: CatalogSearchParams,
  query: string,
  category: string
): string {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(currentParams)) {
    if (key === "q" || key === "category" || value === undefined) {
      continue
    }

    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item))
    } else {
      params.set(key, value)
    }
  }

  const normalizedQuery = query.trim()
  if (normalizedQuery) {
    params.set("q", normalizedQuery)
  }
  if (category && category !== "Semua") {
    params.set("category", category)
  }

  const queryString = params.toString()
  return queryString ? `${pathname}?${queryString}` : pathname
}
