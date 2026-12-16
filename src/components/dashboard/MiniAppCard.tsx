"use client"

import Link from "next/link"
import type { MiniApp, MiniAppStatus } from "@/mini-apps/registry"

const STATUS_LABELS: Record<MiniAppStatus, string> = {
  implemented: "Tersedia",
  planned: "Perlu Direvisi",
  "coming-soon": "Segera Hadir",
}

const STATUS_COLORS: Record<MiniAppStatus, string> = {
  implemented: "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]",
  planned: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  "coming-soon": "bg-[var(--yh-bg-muted)] text-[var(--yh-text-secondary)]",
}

export default function MiniAppCard({
  app,
}: {
  app: MiniApp
}) {
  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] transition-all duration-[var(--yh-duration)] hover:[transform:var(--yh-hover-transform)] hover:border-[var(--yh-border-strong)] hover:shadow-[var(--yh-shadow-card-hover)]">
      <div>
        <div className="mb-4 flex items-start justify-between gap-3">
          <Link
            href={app.route}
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
          href={app.route}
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
            className={`rounded-[var(--yh-radius-pill)] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${STATUS_COLORS[app.status]}`}
          >
            {STATUS_LABELS[app.status]}
          </span>
          <span className="text-xs font-medium text-[var(--yh-text-muted)]">
            {app.category}
          </span>
        </div>
      </div>
    </article>
  )
}