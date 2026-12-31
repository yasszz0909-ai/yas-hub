"use client"

import Link from "next/link"
import { useState } from "react"
import { Heart } from "lucide-react"
import { AppIcon } from "@/components/icons/AppIcon"
import { useInView } from "@/components/useInView"
import { useAuth } from "@/app/providers"
import { useToast } from "@/components/Common/Toast"
import { getMiniAppReleaseTag } from "@/lib/miniapp-release"
import type { MiniApp } from "@/mini-apps/registry"
import {
  AVAILABILITY_STATUS_LABELS,
  AVAILABILITY_STATUS_COLORS,
} from "@/mini-apps/constants"

export default function MiniAppCard({
  app,
  route,
  initialFavorited = false,
  onFavoriteChange,
}: {
  app: MiniApp
  route: string
  initialFavorited?: boolean
  onFavoriteChange?: (miniAppId: string, favorited: boolean) => void
}) {
  const { user } = useAuth()
  const toast = useToast()
  const releaseTag = getMiniAppReleaseTag(app)
  const [favorited, setFavorited] = useState(initialFavorited)
  const { ref: revealRef, inView } = useInView<HTMLElement>()
  const [prevInitialFavorited, setPrevInitialFavorited] = useState(initialFavorited)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState("")

  if (initialFavorited !== prevInitialFavorited) {
    setPrevInitialFavorited(initialFavorited)
    setFavorited(initialFavorited)
  }

  const handleToggleFavorite = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()

    if (!user) {
      setFeedback("Masuk untuk menyimpan favorit.")
      return
    }
    if (busy) return

    setBusy(true)
    setFeedback("")
    const nextState = !favorited

    try {
      const response = nextState
        ? await fetch("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ miniAppId: app.id }),
          })
        : await fetch(`/api/favorites/${encodeURIComponent(app.id)}`, {
            method: "DELETE",
          })

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string }
        setFeedback(body.error || "Gagal memperbarui favorit.")
        return
      }

      setFavorited(nextState)
      onFavoriteChange?.(app.id, nextState)

      if (!nextState) {
        // Toast dengan tombol Urungkan: pulihkan favorit tanpa konfirmasi ulang.
        toast.showWithAction(
          `${app.name} dihapus dari favorit.`,
          "Urungkan",
          () => {
            setFavorited(true)
            onFavoriteChange?.(app.id, true)
            void fetch("/api/favorites", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ miniAppId: app.id }),
            }).catch(() => {})
          },
          { type: "success" }
        )
      }

      // Fire-and-forget privacy-safe analytics event
      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          miniAppId: app.id,
          eventType: nextState ? "app_favorite" : "app_unfavorite",
        }),
      }).catch(() => {})
    } catch {
      setFeedback("Koneksi gagal.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <article
      ref={revealRef}
      data-revealed={inView}
      className="yh-reveal yh-card-sheen group flex flex-col justify-between overflow-hidden rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] transition-all duration-[var(--yh-duration)] hover:[transform:var(--yh-hover-transform)] hover:border-[var(--yh-border-strong)] hover:shadow-[var(--yh-shadow-card-hover)]"
    >
      <div>
        <div className="mb-4 flex items-start justify-between gap-3">
          <Link
            href={route}
            prefetch={false}
            aria-label={`Buka ${app.name}`}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
          >
            <AppIcon name={app.icon} size={26} />
          </Link>

          <button
            type="button"
            onClick={handleToggleFavorite}
            disabled={busy}
            aria-pressed={favorited}
            aria-label={
              favorited
                ? `Hapus ${app.name} dari favorit`
                : `Simpan ${app.name} ke favorit`
            }
            title={
              user
                ? favorited
                  ? "Hapus dari favorit"
                  : "Simpan ke favorit"
                : "Masuk untuk menyimpan favorit"
            }
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--yh-radius-control)] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:opacity-60 ${
              favorited
                ? "border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-400"
                : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
            }`}
          >
            <Heart
              className="h-4 w-4"
              fill={favorited ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
        </div>

        <Link
          href={route}
          prefetch={false}
          className="block rounded-[var(--yh-radius-control)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <h2 className="mb-2 flex flex-wrap items-center gap-2 text-lg font-semibold text-[var(--yh-text-primary)] transition-colors duration-[var(--yh-duration)] group-hover:text-[var(--yh-accent-text)]">
            {app.name}
            {releaseTag === "new" && (
              <span className="rounded-[var(--yh-radius-pill)] bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Baru
              </span>
            )}
            {releaseTag === "beta" && (
              <span className="rounded-[var(--yh-radius-pill)] bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Beta
              </span>
            )}
          </h2>
          <p className="mb-4 line-clamp-2 text-sm text-[var(--yh-text-secondary)]">
            {app.description}
          </p>
        </Link>
        {feedback && (
          <p className="mb-3 text-xs text-amber-700 dark:text-amber-300" role="status">
            {feedback}
          </p>
        )}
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
            <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-bg-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--yh-text-muted)]">
              v{app.version}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}