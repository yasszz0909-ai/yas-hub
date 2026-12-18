"use client"

import Link from "next/link"
import type { MiniApp } from "@/mini-apps/registry"
import {
  AVAILABILITY_STATUS_LABELS,
  AVAILABILITY_STATUS_COLORS,
  IMPLEMENTATION_STATUS_LABELS,
} from "@/mini-apps/constants"

export default function MiniAppCard({
  app,
  route,
}: {
  app: MiniApp
  route: string
}) {
  const availabilityLabel = AVAILABILITY_STATUS_LABELS[app.availabilityStatus] || app.availabilityStatus
  const availabilityColor = AVAILABILITY_STATUS_COLORS[app.availabilityStatus] || "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]"

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] transition-all duration-[var(--yh-duration)] hover:[transform:var(--yh-hover-transform)] hover:border-[var(--yh-border-strong)] hover:shadow-[var(--yh-shadow-card-hover)]">
      <div>
        <div className="mb-4 flex items-start justify-between gap-3">
          <Link
            href={route}
            prefetch={false}
            aria-label={`Buka ${app.name}`}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <span className="text-2xl" aria-hidden="true">
              {app.icon}
            </span>
          </Link>
        </div>

        <Link
          href={route}
          prefetch={false}
          className="block rounded-[var(--yh-radius-control)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <h2 className="mb-2 text-lg font-semibold text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] group-hover:text-[var(--yh-accent-text)]">
            {app.name}
          </h2>
          <p className="mb-4 line-clamp-2 text-sm text-[var(--yh-text-secondary)]">
            {app.description}
          </p>
        </Link>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`rounded-[var(--yh-radius-pill)] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${AVAILABILITY_STATUS_COLORS[app.availabilityStatus] || "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]"}`}
          >
            {AVAILABILITY_STATUS_LABELS[app.availabilityStatus] || app.availabilityStatus}
          </span>
          <span className="text-xs font-medium text-[var(--yh-text-muted)]">
            {app.category}
          </span>
          {app.version && (
            <span className="rounded-[var(--yh-radius-pill)] px-2 py-0.5 text-[10px] font-medium text-[var(--yh-text-muted)] bg-[var(--yh-bg-muted)]">
              v{app.version}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}