"use client"

import { useState, type FormEvent } from "react"
import { Save } from "lucide-react"
import AvatarCropper from "@/components/account/AvatarCropper"

export default function ProfileEditor({
  initialDisplayName,
  initialAvatarUrl,
}: {
  initialDisplayName: string
  initialAvatarUrl: string
}) {
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [isError, setIsError] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage("")
    setIsError(false)

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          avatarUrl: avatarUrl.trim(),
        }),
      })
      const payload = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        setIsError(true)
        setMessage(payload.error || "Gagal memperbarui profil.")
      } else {
        setIsError(false)
        setMessage("Profil berhasil diperbarui.")
      }
    } catch {
      setIsError(true)
      setMessage("Terjadi kendala koneksi saat menyimpan profil.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="profile-display-name"
          className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]"
        >
          Nama Tampilan
        </label>
        <input
          id="profile-display-name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          minLength={2}
          maxLength={80}
          required
          className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="profile-avatar-url"
          className="mb-1.5 block text-sm font-medium text-[var(--yh-text-primary)]"
        >
          URL Avatar (HTTPS, opsional)
        </label>
        <input
          id="profile-avatar-url"
          type="url"
          value={avatarUrl}
          onChange={(e) => setAvatarUrl(e.target.value)}
          placeholder="https://..."
          className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] px-3.5 py-2 text-sm text-[var(--yh-text-primary)] focus:border-[var(--yh-accent)] focus:outline-none"
        />
        <p className="mt-1 text-xs text-[var(--yh-text-muted)]">
          Peran Admin dan Developer hanya dikelola oleh server dan tidak dapat diubah di sini.
        </p>
      </div>

      <AvatarCropper onCropped={(dataUrl) => setAvatarUrl(dataUrl)} />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Menyimpan..." : "Simpan Profil"}
        </button>
        {message && (
          <p
            role={isError ? "alert" : "status"}
            className={`text-sm ${
              isError ? "text-red-600 dark:text-red-400" : "text-[var(--yh-accent-text)]"
            }`}
          >
            {message}
          </p>
        )}
      </div>
    </form>
  )
}
