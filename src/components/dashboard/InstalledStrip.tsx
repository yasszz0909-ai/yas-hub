"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CheckCircle2, Clock } from "lucide-react"
import { AppIcon } from "@/components/icons/AppIcon"
import { useAuth } from "@/app/providers"
import type { MiniApp } from "@/mini-apps/registry"

interface InstalledRecord {
  mini_app_id: string
  installed: boolean
  enabled: boolean
  installed_version: string | null
  last_used_at: string | null
}

export default function InstalledStrip({ allApps }: { allApps: MiniApp[] }) {
  const { user } = useAuth()
  const [records, setRecords] = useState<InstalledRecord[]>([])

  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId) return
    let active = true
    fetch("/api/mini-apps/installed")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: InstalledRecord[]; schemaReady?: boolean } | null) => {
        if (!active || !payload?.schemaReady || !payload.data) return
        setRecords(payload.data.filter((item) => item.installed && item.enabled))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [userId])

  const matched = records
    .map((record) => ({
      record,
      app: allApps.find((app) => app.id === record.mini_app_id),
    }))
    .filter((entry): entry is { record: InstalledRecord; app: MiniApp } =>
      Boolean(entry.app)
    )

  if (!user || matched.length === 0) return null

  return (
    <section className="mt-10" aria-labelledby="installed-heading">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
          <h2
            id="installed-heading"
            className="text-xl font-bold text-[var(--yh-text-primary)]"
          >
            Terpasang & Terakhir Digunakan
          </h2>
        </div>
      </div>

      <div className="grid gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-4">
        {matched.map(({ app, record }) => (
          <Link
            key={app.id}
            href={`/apps/${app.slug}`}
            className="flex items-center gap-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] transition-colors hover:border-[var(--yh-accent)]"
          >
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-xl"
            >
              <AppIcon name={app.icon} size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--yh-text-primary)]">
                {app.name}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--yh-text-muted)]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {record.last_used_at
                  ? new Date(record.last_used_at).toLocaleDateString("id-ID")
                  : `v${record.installed_version || app.version}`}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
