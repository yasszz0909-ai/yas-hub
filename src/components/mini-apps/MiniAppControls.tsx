"use client"

import { useEffect, useState } from "react"
import { ArrowUpCircle, Download, Heart, Power, Share2, Trash2 } from "lucide-react"
import { useAuth } from "@/app/providers"
import { isUpdateAvailable } from "@/mini-apps/versioning"

interface InstalledState {
  installed: boolean
  enabled: boolean
  installed_version: string | null
}

export default function MiniAppControls({
  miniAppId,
  miniAppName,
  latestVersion,
}: {
  miniAppId: string
  miniAppName: string
  latestVersion: string
}) {
  const { user } = useAuth()
  const [favorited, setFavorited] = useState(false)
  const [installedState, setInstalledState] = useState<InstalledState | null>(null)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [notice, setNotice] = useState("")
  const [schemaReady, setSchemaReady] = useState(true)

  useEffect(() => {
    // Record privacy-safe app open event once per mount
    fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ miniAppId, eventType: "app_open" }),
    }).catch(() => {})
  }, [miniAppId])

  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId) return

    let active = true

    fetch("/api/favorites")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: Array<{ mini_app_id: string }> } | null) => {
        if (!active || !payload?.data) return
        setFavorited(payload.data.some((item) => item.mini_app_id === miniAppId))
      })
      .catch(() => {})

    fetch("/api/mini-apps/installed")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            data?: Array<{
              mini_app_id: string
              installed: boolean
              enabled: boolean
              installed_version: string | null
            }>
            schemaReady?: boolean
          } | null
        ) => {
          if (!active || !payload) return
          if (payload.schemaReady === false) {
            setSchemaReady(false)
            return
          }
          const found = payload.data?.find((item) => item.mini_app_id === miniAppId)
          setInstalledState(
            found
              ? {
                  installed: found.installed,
                  enabled: found.enabled,
                  installed_version: found.installed_version,
                }
              : null
          )
        }
      )
      .catch(() => {})

    return () => {
      active = false
    }
  }, [miniAppId, userId])

  const handleToggleFavorite = async () => {
    if (!user) {
      setNotice("Masuk dengan Google untuk menyimpan favorit.")
      return
    }
    setBusyAction("favorite")
    setNotice("")
    const next = !favorited
    try {
      const res = next
        ? await fetch("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ miniAppId }),
          })
        : await fetch(`/api/favorites/${encodeURIComponent(miniAppId)}`, {
            method: "DELETE",
          })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        setNotice(body.error || "Gagal memperbarui favorit.")
        return
      }
      setFavorited(next)
      setNotice(
        next ? `${miniAppName} ditambahkan ke Favorit.` : `${miniAppName} dihapus dari Favorit.`
      )
    } catch {
      setNotice("Koneksi gagal.")
    } finally {
      setBusyAction(null)
    }
  }

  const handleInstallOrUpdate = async () => {
    if (!user) {
      setNotice("Masuk dengan Google untuk memasang MiniApp.")
      return
    }
    setBusyAction("install")
    setNotice("")
    try {
      const res = await fetch("/api/mini-apps/installed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ miniAppId, enabled: true, touchLastUsed: true }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        setNotice(body.error || "Gagal memasang MiniApp.")
        return
      }
      setInstalledState({
        installed: true,
        enabled: true,
        installed_version: latestVersion,
      })
      setNotice(`${miniAppName} v${latestVersion} terpasang.`)
      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ miniAppId, eventType: "app_install" }),
      }).catch(() => {})
    } catch {
      setNotice("Koneksi gagal.")
    } finally {
      setBusyAction(null)
    }
  }

  const handleToggleEnabled = async () => {
    if (!installedState) return
    setBusyAction("toggle")
    setNotice("")
    const nextEnabled = !installedState.enabled
    try {
      const res = await fetch(`/api/mini-apps/installed/${encodeURIComponent(miniAppId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        setNotice(body.error || "Gagal mengubah status MiniApp.")
        return
      }
      setInstalledState({ ...installedState, enabled: nextEnabled })
      setNotice(nextEnabled ? "MiniApp diaktifkan." : "MiniApp dinonaktifkan sementara.")
    } catch {
      setNotice("Koneksi gagal.")
    } finally {
      setBusyAction(null)
    }
  }

  const handleUninstall = async () => {
    setBusyAction("uninstall")
    setNotice("")
    try {
      const res = await fetch(`/api/mini-apps/installed/${encodeURIComponent(miniAppId)}`, {
        method: "DELETE",
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        setNotice(body.error || "Gagal menghapus instalasi.")
        return
      }
      setInstalledState(null)
      setNotice(`${miniAppName} dicopot dari daftar terpasang.`)
      fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ miniAppId, eventType: "app_uninstall" }),
      }).catch(() => {})
    } catch {
      setNotice("Koneksi gagal.")
    } finally {
      setBusyAction(null)
    }
  }

  const handleShare = async () => {
    setNotice("")
    const url = window.location.href
    const shareData = {
      title: `${miniAppName} — Yas-Hub`,
      text: `${miniAppName} di Yas-Hub`,
      url,
    }
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(shareData)
        return
      }
      await navigator.clipboard.writeText(url)
      setNotice("Tautan mini-app disalin.")
    } catch {
      // Pengguna membatalkan dialog berbagi.
    }
  }

  const hasUpdate =
    installedState?.installed &&
    installedState.installed_version &&
    isUpdateAvailable(installedState.installed_version, latestVersion)

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggleFavorite}
          disabled={busyAction !== null}
          className={`inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
            favorited
              ? "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300"
              : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          }`}
        >
          <Heart className="h-4 w-4" fill={favorited ? "currentColor" : "none"} aria-hidden="true" />
          {favorited ? "Difavoritkan" : "Favoritkan"}
        </button>

        {schemaReady && !installedState?.installed && (
          <button
            type="button"
            onClick={handleInstallOrUpdate}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Pasang
          </button>
        )}

        {schemaReady && installedState?.installed && (
          <>
            {hasUpdate && (
              <button
                type="button"
                onClick={handleInstallOrUpdate}
                disabled={busyAction !== null}
                className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-sm font-medium text-amber-800 dark:text-amber-200 disabled:opacity-60"
              >
                <ArrowUpCircle className="h-4 w-4" aria-hidden="true" />
                Perbarui ke v{latestVersion}
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleEnabled}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 px-3.5 py-2 text-sm font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] disabled:opacity-60"
            >
              <Power className="h-4 w-4" aria-hidden="true" />
              {installedState.enabled ? "Aktif" : "Nonaktif"}
            </button>
            <button
              type="button"
              onClick={handleUninstall}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-sm font-medium text-red-700 dark:text-red-300 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Copot
            </button>
          </>
        )}

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 px-3.5 py-2 text-sm font-medium text-[var(--yh-text-primary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          Bagikan
        </button>
      </div>

      {notice && (
        <p role="status" className="text-xs text-[var(--yh-text-secondary)]">
          {notice}
        </p>
      )}
    </div>
  )
}
