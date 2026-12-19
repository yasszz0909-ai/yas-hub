"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Clock,
  FileText,
  Image as ImageIcon,
  Lock,
  Plus,
  Sparkles,
  Video,
  X,
} from "lucide-react"
import { useAuth } from "@/app/providers"

interface StoryItem {
  id: string
  user_id: string
  media_type: "text" | "image" | "video"
  text_content: string
  media_url: string | null
  video_duration_sec: number | null
  expires_at: string
  created_at: string
}

function getExpiryLabel(expiresAt: string): string {
  const parsed = new Date(expiresAt)
  if (Number.isNaN(parsed.getTime())) return ""
  return parsed.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function StoryStrip({ compact = false }: { compact?: boolean }) {
  const { user, loading: authLoading } = useAuth()
  const [stories, setStories] = useState<StoryItem[]>([])
  const [schemaReady, setSchemaReady] = useState(true)
  const [loading, setLoading] = useState(false)
  const [selectedStory, setSelectedStory] = useState<StoryItem | null>(null)

  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId) return
    let active = true
    const timer = window.setTimeout(() => {
      if (!active) return
      setLoading(true)
      fetch("/api/stories", { cache: "no-store" })
        .then(async (res) => {
          if (!res.ok) return null
          return (await res.json()) as {
            schemaReady?: boolean
            data?: StoryItem[]
          }
        })
        .then((payload) => {
          if (!active || !payload) return
          setSchemaReady(payload.schemaReady !== false)
          setStories(payload.data ?? [])
        })
        .catch(() => {
          // Silently fail on dashboard strip when offline
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [userId])

  const cardSize = compact ? "w-28" : "w-36 sm:w-40"

  return (
    <section
      aria-labelledby="dashboard-stories-heading"
      className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)] sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--yh-accent-text)]" aria-hidden="true" />
          <h2
            id="dashboard-stories-heading"
            className="text-sm font-semibold text-[var(--yh-text-primary)]"
          >
            Stories
          </h2>
          <span className="text-xs text-[var(--yh-text-muted)]">24 jam</span>
        </div>
        <Link
          href={user ? "/stories" : "/login?next=/stories"}
          className="text-xs font-medium text-[var(--yh-accent-text)] transition-colors hover:underline"
        >
          {user ? "Lihat semua" : "Masuk"}
        </Link>
      </div>

      {authLoading ? (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`${cardSize} h-28 shrink-0 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-secondary)]`}
            />
          ))}
        </div>
      ) : !user ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-[var(--yh-text-secondary)]">
            <Lock className="h-4 w-4 shrink-0 text-[var(--yh-accent-text)]" aria-hidden="true" />
            <span>Masuk dengan Google untuk melihat dan membagikan Stories 24 jam.</span>
          </div>
          <Link
            href="/login?next=/stories"
            className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
          >
            Masuk
          </Link>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {/* Add Story Tile */}
          <Link
            href="/stories"
            className={`${cardSize} group flex ${
              compact ? "h-24" : "h-32"
            } shrink-0 flex-col items-center justify-center gap-2 rounded-[var(--yh-radius-control)] border border-dashed border-[var(--yh-border-strong)] bg-[var(--yh-bg-secondary)]/40 p-3 text-center transition-colors hover:border-[var(--yh-accent)] hover:bg-[var(--yh-accent-soft)]`}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)] transition-transform duration-[var(--yh-duration)] group-hover:scale-105">
              <Plus className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium text-[var(--yh-text-primary)]">
              Buat Story
            </span>
          </Link>

          {loading ? (
            [1, 2].map((idx) => (
              <div
                key={idx}
                className={`${cardSize} ${
                  compact ? "h-24" : "h-32"
                } shrink-0 animate-pulse rounded-[var(--yh-radius-control)] bg-[var(--yh-bg-secondary)]`}
              />
            ))
          ) : !schemaReady ? (
            <div className="flex min-w-[220px] flex-1 items-center rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-4 py-3 text-xs text-[var(--yh-text-secondary)]">
              Tabel Stories belum aktif di Supabase. Jalankan migrasi{" "}
              <code className="mx-1">20261218_011_stories.sql</code> untuk mulai menampilkan story.
            </div>
          ) : stories.length === 0 ? (
            <div className="flex min-w-[220px] flex-1 items-center rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-4 py-3 text-xs text-[var(--yh-text-secondary)]">
              Belum ada story aktif saat ini. Bagikan pembaruan pertama Anda.
            </div>
          ) : (
            stories.map((story) => {
              const Icon =
                story.media_type === "image"
                  ? ImageIcon
                  : story.media_type === "video"
                    ? Video
                    : FileText
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setSelectedStory(story)}
                  className={`${cardSize} flex ${
                    compact ? "h-24" : "h-32"
                  } shrink-0 flex-col justify-between rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/35 bg-[var(--yh-accent-soft)]/50 p-3 text-left transition-all duration-[var(--yh-duration)] hover:border-[var(--yh-accent)] hover:bg-[var(--yh-accent-soft)]`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--yh-bg-card)] text-[var(--yh-accent-text)]">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-[var(--yh-text-muted)]">
                      <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                      {getExpiryLabel(story.expires_at)}
                    </span>
                  </div>
                  <p className="line-clamp-3 text-xs font-medium leading-snug text-[var(--yh-text-primary)]">
                    {story.text_content ||
                      (story.media_type === "video" ? "Story Video" : "Story Foto")}
                  </p>
                </button>
              )
            })
          )}
        </div>
      )}

      {/* Lightweight Story Detail Dialog */}
      {selectedStory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="story-modal-title"
          onClick={() => setSelectedStory(null)}
        >
          <div
            className="w-full max-w-md space-y-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-strong)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card-hover)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  id="story-modal-title"
                  className="text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]"
                >
                  Story · {selectedStory.media_type}
                </span>
                <span className="text-xs text-[var(--yh-text-muted)]">
                  s.d. {getExpiryLabel(selectedStory.expires_at)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStory(null)}
                aria-label="Tutup story"
                className="rounded-[var(--yh-radius-control)] p-1.5 text-[var(--yh-text-secondary)] hover:bg-[var(--yh-accent-soft)] hover:text-[var(--yh-accent-text)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {selectedStory.text_content && (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--yh-text-primary)]">
                {selectedStory.text_content}
              </p>
            )}

            {selectedStory.media_url && (
              <a
                href={selectedStory.media_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3.5 py-2 text-xs font-medium text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)]"
              >
                Buka Media HTTPS →
              </a>
            )}

            <div className="flex justify-end border-t border-[var(--yh-border-surface)] pt-3">
              <Link
                href="/stories"
                className="text-xs font-medium text-[var(--yh-accent-text)] hover:underline"
              >
                Kelola di halaman Stories →
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
