"use client"

import { useEffect, useState } from "react"
import { ShieldCheck, ShieldOff } from "lucide-react"
import { useAuth } from "@/app/providers"
import { getPermissionDefinition } from "@/mini-apps/constants"

interface PermissionRecord {
  permission_id: string
  granted: boolean
}

export default function PermissionGate({
  miniAppId,
  declaredPermissions,
}: {
  miniAppId: string
  declaredPermissions: string[]
}) {
  const { user } = useAuth()
  const [grants, setGrants] = useState<Record<string, boolean>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState("")
  const [schemaReady, setSchemaReady] = useState(true)

  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId || declaredPermissions.length === 0) return
    let active = true
    fetch(`/api/mini-apps/permissions?miniAppId=${encodeURIComponent(miniAppId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (payload: { data?: PermissionRecord[]; schemaReady?: boolean } | null) => {
          if (!active || !payload) return
          if (payload.schemaReady === false) {
            setSchemaReady(false)
            return
          }
          const map: Record<string, boolean> = {}
          for (const item of payload.data ?? []) {
            map[item.permission_id] = item.granted
          }
          setGrants(map)
        }
      )
      .catch(() => {})
    return () => {
      active = false
    }
  }, [miniAppId, userId, declaredPermissions.length])

  if (declaredPermissions.length === 0) return null

  const updatePermission = async (permissionId: string, granted: boolean) => {
    if (!user) {
      setNotice("Masuk dengan Google untuk mengelola izin MiniApp.")
      return
    }
    setBusyId(permissionId)
    setNotice("")
    try {
      const res = await fetch("/api/mini-apps/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ miniAppId, permissionId, granted }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        setNotice(body.error || "Gagal menyimpan izin.")
        return
      }
      setGrants((prev) => ({ ...prev, [permissionId]: granted }))
      setNotice(granted ? "Izin diberikan." : "Izin ditolak/dicabut.")
    } catch {
      setNotice("Koneksi gagal.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section
      aria-labelledby="permissions-heading"
      className="mt-6 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
    >
      <div className="mb-3 flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
        <h2
          id="permissions-heading"
          className="text-base font-semibold text-[var(--yh-text-primary)]"
        >
          Izin yang Diminta
        </h2>
      </div>
      <p className="mb-4 text-xs text-[var(--yh-text-secondary)]">
        MiniApp tidak pernah memberikan izin secara otomatis. Anda dapat menyetujui, menolak, atau mencabut izin kapan saja.
      </p>

      <ul className="space-y-3">
        {declaredPermissions.map((permId) => {
          const def = getPermissionDefinition(permId)
          const isGranted = grants[permId] === true
          return (
            <li
              key={permId}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--yh-text-primary)]">
                  {def ? def.label : permId}
                </p>
                <p className="text-xs text-[var(--yh-text-secondary)]">
                  {def
                    ? def.description
                    : "Kapabilitas tambahan yang dideklarasikan oleh MiniApp."}
                </p>
              </div>
              {user && schemaReady ? (
                <div className="flex items-center gap-2">
                  {isGranted ? (
                    <button
                      type="button"
                      disabled={busyId === permId}
                      onClick={() => updatePermission(permId, false)}
                      className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 disabled:opacity-60"
                    >
                      <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Cabut
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === permId}
                      onClick={() => updatePermission(permId, true)}
                      className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)] hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-60"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Izinkan
                    </button>
                  )}
                </div>
              ) : (
                <span className="rounded-full bg-[var(--yh-bg-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--yh-text-muted)]">
                  Memerlukan persetujuan
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {notice && (
        <p role="status" className="mt-3 text-xs text-[var(--yh-text-secondary)]">
          {notice}
        </p>
      )}
    </section>
  )
}
