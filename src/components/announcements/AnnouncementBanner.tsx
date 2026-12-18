"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, CheckCircle2, Info, Megaphone, ShieldAlert, X } from "lucide-react"
import { useAuth } from "@/app/providers"

interface Announcement {
  id: string
  title: string
  content: string
  severity: "info" | "warning" | "success" | "critical"
  created_at: string
  isRead: boolean
}

const SEVERITY_STYLES: Record<
  Announcement["severity"],
  { wrapper: string; icon: React.ReactNode }
> = {
  info: {
    wrapper:
      "border-blue-500/30 bg-blue-500/10 text-blue-900 dark:text-blue-100",
    icon: <Info className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />,
  },
  success: {
    wrapper:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100",
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />,
  },
  warning: {
    wrapper:
      "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100",
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />,
  },
  critical: {
    wrapper:
      "border-red-500/30 bg-red-500/10 text-red-900 dark:text-red-100",
    icon: <ShieldAlert className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />,
  },
}

export default function AnnouncementBanner() {
  const { user } = useAuth()
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [dismissedIds, setDismissedIds] = useState<string[]>([])

  const userId = user?.id ?? null

  useEffect(() => {
    let active = true
    fetch("/api/announcements")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: Announcement[] } | null) => {
        if (!active || !payload?.data) return
        setAnnouncements(payload.data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [userId])

  const visible = announcements.filter(
    (item) => !dismissedIds.includes(item.id) && !(user && item.isRead)
  )

  if (visible.length === 0) return null

  const handleDismiss = async (id: string) => {
    setDismissedIds((prev) => [...prev, id])
    if (user) {
      fetch(`/api/announcements/${encodeURIComponent(id)}/read`, {
        method: "POST",
      }).catch(() => {})
    }
  }

  return (
    <section aria-label="Pengumuman platform" className="mb-6 space-y-3">
      {visible.map((item) => {
        const style = SEVERITY_STYLES[item.severity] ?? SEVERITY_STYLES.info
        return (
          <div
            key={item.id}
            role="status"
            className={`flex items-start gap-3 rounded-[var(--yh-radius-card)] border px-4 py-3.5 shadow-sm backdrop-blur-[var(--yh-blur)] ${style.wrapper}`}
          >
            {style.icon}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-sm font-semibold">
                  <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.title}
                </span>
                {!item.isRead && (
                  <span className="rounded-full bg-[var(--yh-accent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--yh-accent-fg)]">
                    Baru
                  </span>
                )}
              </div>
              <p className="mt-1 whitespace-pre-line text-sm opacity-90">
                {item.content}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDismiss(item.id)}
              aria-label={`Tandai "${item.title}" sebagai sudah dibaca`}
              className="rounded-[var(--yh-radius-control)] p-1 opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </section>
  )
}
