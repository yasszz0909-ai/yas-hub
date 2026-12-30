"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { Heart } from "lucide-react"
import {
  readAnimeFavorites,
  removeAnimeFavorite,
  type AnimeFavoriteEntry,
} from "@/lib/animehub/favorites"

export default function AnimeFavorites() {
  const [entries, setEntries] = useState<AnimeFavoriteEntry[]>([])

  const load = useCallback(() => setEntries(readAnimeFavorites()), [])

  useEffect(() => {
    load()
    window.addEventListener("storage", load)
    return () => window.removeEventListener("storage", load)
  }, [load])

  if (entries.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-[var(--yh-border-surface)] px-4 py-6 text-center text-sm text-[var(--yh-text-secondary)]">
        Belum ada judul anime favorit. Buka judul di AnimeHub lalu tekan
        &ldquo;Tambah ke Favorit&rdquo;.
      </p>
    )
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map((entry) => (
        <li
          key={entry.slug}
          className="flex items-center gap-2 rounded-2xl border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-3"
        >
          <Link
            href={`/apps/anime-hub/watch/${entry.slug}`}
            className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--yh-text-primary)] hover:text-[var(--yh-accent-text)]"
          >
            {entry.title}
          </Link>
          <button
            type="button"
            onClick={() => {
              removeAnimeFavorite(entry.slug)
              load()
            }}
            aria-label={`Hapus ${entry.title} dari favorit`}
            className="rounded-full border border-[var(--yh-border-surface)] p-1.5 text-[var(--yh-accent-text)] transition-colors hover:border-[var(--yh-accent)]"
          >
            <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  )
}
