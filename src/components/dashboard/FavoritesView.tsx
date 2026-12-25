"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { Heart } from "lucide-react"
import { useAuth } from "@/app/providers"
import MiniAppCard from "@/components/dashboard/MiniAppCard"
import type { MiniApp } from "@/mini-apps/registry"

interface FavoriteRecord {
  id: string
  mini_app_id: string
  created_at: string
}

export default function FavoritesView({ allApps }: { allApps: MiniApp[] }) {
  const { user, loading: authLoading } = useAuth()
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [schemaNotice, setSchemaNotice] = useState("")

  const loadFavorites = useCallback(async () => {
    if (!user) {
      setFavoriteIds([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError("")
    setSchemaNotice("")

    try {
      const response = await fetch("/api/favorites")
      const payload = (await response.json()) as {
        data?: FavoriteRecord[]
        configured?: boolean
        schemaReady?: boolean
        message?: string
        error?: string
      }

      if (!response.ok) {
        setError(payload.error || "Gagal memuat daftar favorit.")
        return
      }

      if (payload.schemaReady === false) {
        setSchemaNotice(
          payload.message ||
            "Tabel favorites belum aktif di database. Jalankan migrasi supabase/migrations/20261225_018_favorites_table.sql."
        )
        setFavoriteIds([])
        return
      }

      setFavoriteIds((payload.data ?? []).map((item) => item.mini_app_id))
    } catch {
      setError("Tidak dapat terhubung ke server.")
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (authLoading) return
    const timer = window.setTimeout(() => {
      void loadFavorites()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [authLoading, loadFavorites])

  const favoriteApps = favoriteIds
    .map((id) => allApps.find((app) => app.id === id))
    .filter((app): app is MiniApp => Boolean(app))

  if (authLoading || loading) {
    return (
      <div className="grid grid-cols-1 gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-52 animate-pulse rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-6"
          />
        ))}
      </div>
    )
  }

  if (!user) {
    return (
      <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-10 text-center shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
          <Heart className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-semibold text-[var(--yh-text-primary)]">
          Masuk untuk melihat Favorit
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--yh-text-secondary)]">
          Daftar MiniApp favorit tersimpan secara privat di akun Google Anda.
        </p>
        <Link
          href="/login?next=/favorit"
          className="mt-6 inline-flex rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-5 py-2.5 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
        >
          Masuk dengan Google
        </Link>
      </div>
    )
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-[var(--yh-radius-card)] border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-700 dark:text-red-300"
      >
        {error}
      </div>
    )
  }

  if (schemaNotice) {
    return (
      <div className="rounded-[var(--yh-radius-card)] border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-800 dark:text-amber-200">
        {schemaNotice}
      </div>
    )
  }

  if (favoriteApps.length === 0) {
    return (
      <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-10 text-center shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
          <Heart className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-semibold text-[var(--yh-text-primary)]">
          Belum ada MiniApp favorit
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--yh-text-secondary)]">
          Klik ikon hati pada kartu MiniApp di katalog untuk menyimpannya di sini.
        </p>
        <Link
          href="/apps"
          className="mt-6 inline-flex rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-5 py-2.5 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
        >
          Jelajahi MiniApp
        </Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-[var(--yh-gap-grid)] sm:grid-cols-2 xl:grid-cols-3">
      {favoriteApps.map((app) => (
        <MiniAppCard
          key={app.id}
          app={app}
          route={`/apps/${app.slug}`}
          initialFavorited
          onFavoriteChange={(miniAppId, favorited) => {
            if (!favorited) {
              setFavoriteIds((prev) => prev.filter((id) => id !== miniAppId))
            }
          }}
        />
      ))}
    </div>
  )
}
