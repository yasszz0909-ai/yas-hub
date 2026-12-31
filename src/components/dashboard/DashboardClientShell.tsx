"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Search, Trash2 } from "lucide-react"
import { useAuth } from "@/app/providers"
import StoryStrip from "@/components/dashboard/StoryStrip"

export default function DashboardClientShell({
  activeCount,
}: {
  activeCount: number
}) {
  const { user } = useAuth()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [statusMessage, setStatusMessage] = useState("")
  const [clearingRecent, setClearingRecent] = useState(false)

  const displayName =
    (typeof user?.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    user?.email?.split("@")[0] ||
    ""

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    router.push(trimmed ? `/apps?q=${encodeURIComponent(trimmed)}` : "/apps")
  }

  const handleClearRecent = async () => {
    if (clearingRecent || !user) return
    setClearingRecent(true)
    setStatusMessage("")
    try {
      const res = await fetch("/api/mini-apps/recent", { method: "DELETE" })
      if (res.ok) {
        setStatusMessage("Riwayat MiniApp terakhir dibersihkan.")
        router.refresh()
      }
    } catch {
      setStatusMessage("Gagal membersihkan riwayat.")
    } finally {
      setClearingRecent(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="yh-glass relative isolate overflow-hidden rounded-3xl p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 -z-10 h-44 w-44 rounded-full bg-[var(--yh-accent-soft)] blur-3xl"
        />
        <div className="max-w-2xl">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
            Yas-Hub
          </p>
          <h1 className="mb-2 text-2xl font-bold text-[var(--yh-text-primary)] sm:text-3xl">
            {displayName
              ? `Selamat datang kembali, ${displayName}.`
              : "Selamat datang di Yas-Hub."}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--yh-text-secondary)] sm:text-base">
            Satu Hub, Banyak Dunia. Akses seluruh MiniApp, pantau pembaruan,
            dan kelola ruang kerja Anda dari satu tempat.
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mt-5 flex max-w-xl gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--yh-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari MiniApp (mis. File Converter, QR)..."
              aria-label="Cari MiniApp"
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-2.5 pl-10 pr-4 text-sm text-[var(--yh-text-primary)] placeholder:text-[var(--yh-text-muted)] transition-[border-color,box-shadow] focus:border-[var(--yh-accent)] focus:shadow-[0_0_0_4px_var(--yh-accent-soft)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-[var(--yh-radius-control)] border border-white/25 bg-gradient-to-br from-[var(--yh-accent)] to-cyan-400 px-5 py-2.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] shadow-[0_10px_24px_-10px_var(--yh-accent)] transition-[transform,box-shadow,filter] hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_16px_32px_-10px_var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            Cari
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[var(--yh-text-secondary)]">
          <span className="font-medium text-[var(--yh-text-primary)]">
            {activeCount} MiniApp Aktif
          </span>
          <span aria-hidden="true">·</span>
          <span>Google OAuth Only</span>
          {user && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => void handleClearRecent()}
                disabled={clearingRecent}
                className="inline-flex items-center gap-1 text-[var(--yh-text-secondary)] underline-offset-2 hover:text-[var(--yh-accent-text)] hover:underline disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Bersihkan riwayat terakhir
              </button>
            </>
          )}
        </div>

        {statusMessage && (
          <p className="mt-3 text-xs font-medium text-[var(--yh-accent-text)]" role="status">
            {statusMessage}
          </p>
        )}
      </header>

      {/* Stories displayed directly on the Dashboard */}
      <StoryStrip />
    </div>
  )
}
