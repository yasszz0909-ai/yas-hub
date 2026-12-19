"use client"

import { useState } from "react"
import {
  Cloud,
  CloudOff,
  AlertTriangle,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Grid2x2,
  Bell,
  Search,
} from "lucide-react"
import { useAppearance } from "@/app/providers"
import {
  ACCENT_OPTIONS,
  ANIMATION_OPTIONS,
  BACKGROUND_STYLE_OPTIONS,
  BORDER_RADIUS_OPTIONS,
  COLOR_MODE_OPTIONS,
  DENSITY_OPTIONS,
  UI_STYLE_OPTIONS,
  type UiStyle,
} from "@/lib/appearance/config"

function UiStylePreview({
  styleId,
  isDark,
}: {
  styleId: UiStyle
  isDark: boolean
}) {
  const previewStyles: Record<
    UiStyle,
    { canvas: string; card: string; bar: string; chip: string }
  > = {
    modern: {
      canvas: isDark ? "bg-[#0A0F1C]" : "bg-[#F4F6FA]",
      card: isDark
        ? "rounded-lg border border-slate-700 bg-[#121A2B] shadow-md"
        : "rounded-lg border border-slate-300 bg-white shadow-sm",
      bar: isDark ? "bg-slate-100" : "bg-slate-900",
      chip: "rounded-md",
    },
    glass: {
      canvas: isDark
        ? "bg-[#0B1220] bg-[radial-gradient(circle_at_20%_20%,rgba(20,184,166,0.22),transparent_55%)]"
        : "bg-slate-100 bg-[radial-gradient(circle_at_20%_20%,rgba(20,184,166,0.16),transparent_55%)]",
      card: isDark
        ? "rounded-xl border border-white/15 bg-slate-900/65 shadow-md backdrop-blur-sm"
        : "rounded-xl border border-slate-900/10 bg-white/75 shadow-sm backdrop-blur-sm",
      bar: isDark ? "bg-slate-200/80" : "bg-slate-800/80",
      chip: "rounded-full",
    },
    minimal: {
      canvas: isDark ? "bg-[#0B1220]" : "bg-white",
      card: isDark
        ? "rounded-md border border-slate-800 bg-[#0F172A]"
        : "rounded-md border border-slate-200 bg-white",
      bar: isDark ? "bg-slate-300" : "bg-slate-800",
      chip: "rounded",
    },
    bento: {
      canvas: isDark ? "bg-[#090E1A]" : "bg-[#EEF2F7]",
      card: isDark
        ? "rounded-2xl border border-white/10 bg-[#131B2E] shadow-sm"
        : "rounded-2xl border border-slate-900/10 bg-white shadow-sm",
      bar: isDark ? "bg-slate-200" : "bg-slate-800",
      chip: "rounded-lg",
    },
    gradient: {
      canvas: isDark
        ? "bg-[#0B1220] bg-[radial-gradient(circle_at_15%_15%,rgba(20,184,166,0.35),transparent_50%),radial-gradient(circle_at_85%_80%,rgba(139,92,246,0.35),transparent_55%)]"
        : "bg-slate-50 bg-[radial-gradient(circle_at_15%_15%,rgba(20,184,166,0.25),transparent_50%),radial-gradient(circle_at_85%_80%,rgba(139,92,246,0.25),transparent_55%)]",
      card: isDark
        ? "rounded-2xl border border-violet-400/30 bg-slate-900/65 shadow-lg"
        : "rounded-2xl border border-violet-500/25 bg-white/75 shadow-md",
      bar: isDark ? "bg-slate-100" : "bg-slate-900",
      chip: "rounded-full",
    },
  }

  const current = previewStyles[styleId]

  return (
    <div
      aria-hidden="true"
      className={`mb-3 flex h-24 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--yh-border-surface)] p-3 ${current.canvas}`}
    >
      <div className={`w-full max-w-[180px] p-2.5 ${current.card}`}>
        <div className="mb-2 flex items-center justify-between">
          <span className={`h-2 w-14 rounded-full ${current.bar}`} />
          <span
            className={`h-2.5 w-6 ${current.chip}`}
            style={{ backgroundColor: "var(--yh-accent)" }}
          />
        </div>
        <div className="space-y-1.5">
          <div className="h-1.5 w-4/5 rounded-full bg-slate-400/40" />
          <div className="h-1.5 w-3/5 rounded-full bg-slate-400/30" />
        </div>
      </div>
    </div>
  )
}

function ComprehensiveLivePreview() {
  return (
    <section
      aria-labelledby="studio-live-preview"
      className="rounded-[var(--yh-radius-card)] border-[length:var(--yh-border-width,1px)] border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2
            id="studio-live-preview"
            className="text-lg font-bold text-[var(--yh-text-primary)]"
          >
            Pratinjau Komponen Lengkap
          </h2>
          <p className="text-xs text-[var(--yh-text-secondary)]">
            Tombol, navigasi, input, kartu MiniApp, dialog, dan widget dashboard.
          </p>
        </div>
        <Sparkles className="h-5 w-5 text-[var(--yh-accent-text)]" aria-hidden="true" />
      </div>

      {/* Mini Navigation Bar Preview */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-header-bg)] px-3.5 py-2.5 backdrop-blur-[var(--yh-header-blur)]">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] text-xs font-bold text-[var(--yh-btn-primary-fg)]">
            Y
          </span>
          <span className="text-xs font-semibold text-[var(--yh-text-primary)]">
            Navigasi Contoh
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] px-2.5 py-1 font-medium text-[var(--yh-accent-text)]">
            Aktif
          </span>
          <span className="px-2 py-1 text-[var(--yh-text-secondary)]">Katalog</span>
          <Bell className="h-3.5 w-3.5 text-[var(--yh-text-muted)]" aria-hidden="true" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* MiniApp Card Preview */}
        <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/55 p-4 shadow-[var(--yh-shadow-card)] transition-all duration-[var(--yh-duration)] hover:[transform:var(--yh-hover-transform)] hover:border-[var(--yh-accent)]">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--yh-radius-control)] bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
              <Grid2x2 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--yh-text-secondary)]">
              Aktif
            </span>
          </div>
          <p className="text-sm font-semibold text-[var(--yh-text-primary)]">
            QR Generator
          </p>
          <p className="mt-1 text-xs text-[var(--yh-text-secondary)]">
            Contoh tampilan kartu MiniApp dengan radius & kepadatan aktif.
          </p>
        </div>

        {/* Inputs & Buttons Preview */}
        <div className="space-y-3 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/55 p-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--yh-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              readOnly
              value="Contoh kolom pencarian"
              aria-label="Contoh kolom pencarian"
              className="w-full rounded-[var(--yh-radius-control)] border border-[var(--yh-input-border)] bg-[var(--yh-input-bg)] py-1.5 pl-8 pr-3 text-xs text-[var(--yh-text-primary)] outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)]"
            >
              Tombol Utama
            </button>
            <button
              type="button"
              className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-strong)] bg-transparent px-3 py-1.5 text-xs font-medium text-[var(--yh-text-primary)]"
            >
              Sekunder
            </button>
          </div>
        </div>

        {/* Dialog & Dashboard Widget Preview */}
        <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-strong)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card-hover)]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--yh-accent-text)]">
            Pratinjau Dialog / Widget
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--yh-text-primary)]">
            Sinkronisasi Cloud Siap
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--yh-text-secondary)]">
            Contoh permukaan terangkat untuk konfirmasi dan ringkasan dashboard.
          </p>
        </div>
      </div>
    </section>
  )
}

export default function AppearanceStudio() {
  const {
    appearance,
    resolvedTheme,
    mounted,
    syncState,
    syncMessage,
    appearanceVersion,
    setColorMode,
    setUiStyle,
    setAccentColor,
    setDensity,
    setAnimation,
    setBorderRadius,
    setBackgroundStyle,
    saveAppearanceToCloud,
    loadAppearanceFromCloud,
    resetAppearance,
  } = useAppearance()
  const [statusMessage, setStatusMessage] = useState("")

  const announce = (message: string) => {
    setStatusMessage(message)
  }

  const handleReset = () => {
    resetAppearance()
    announce("Pengaturan tampilan dikembalikan ke default (Glass, Teal, Comfortable, Normal).")
  }

  const isDark = resolvedTheme === "dark"

  return (
    <div className="space-y-6">
      {/* Top Action & Cloud Sync Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-[var(--yh-text-primary)]">
              Appearance Studio
            </p>
            {appearanceVersion !== null && (
              <span className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--yh-accent-text)]">
                v{appearanceVersion}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--yh-text-secondary)]">
            Pratinjau langsung tersimpan di perangkat ini. Klik Simpan untuk menyinkronkan ke cloud.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAppearanceFromCloud()}
            disabled={syncState === "syncing"}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-3.5 py-2 text-xs font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Muat Cloud
          </button>
          <button
            type="button"
            onClick={() => void saveAppearanceToCloud()}
            disabled={syncState === "syncing"}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-xs font-medium text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {syncState === "syncing" ? "Menyimpan..." : "Simpan ke Cloud"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-strong)] bg-transparent px-3.5 py-2 text-xs font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Sync / Status Feedback */}
      {(syncMessage || statusMessage) && (
        <div
          role={syncState === "conflict" || syncState === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border px-4 py-3 text-sm ${
            syncState === "conflict" || syncState === "error"
              ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
              : syncState === "local_only"
                ? "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/60 text-[var(--yh-text-secondary)]"
                : "border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
          }`}
        >
          <div className="flex items-center gap-2">
            {syncState === "conflict" || syncState === "error" ? (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : syncState === "local_only" ? (
              <CloudOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{syncMessage || statusMessage}</span>
          </div>
          {syncState === "conflict" && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void loadAppearanceFromCloud()}
                className="rounded-[var(--yh-radius-control)] border border-current px-3 py-1 text-xs font-medium"
              >
                Gunakan Cloud
              </button>
              <button
                type="button"
                onClick={() => void saveAppearanceToCloud({ force: true })}
                className="rounded-[var(--yh-radius-control)] bg-amber-600 px-3 py-1 text-xs font-medium text-white"
              >
                Timpa dengan Lokal
              </button>
            </div>
          )}
        </div>
      )}

      {/* Comprehensive Live Preview */}
      <ComprehensiveLivePreview />

      {/* 1. UI Style Presets (5 exact styles) */}
      <section
        aria-labelledby="studio-ui-style"
        className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
      >
        <h2
          id="studio-ui-style"
          className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]"
        >
          Gaya Antarmuka (UI Style)
        </h2>
        <p className="mb-5 text-sm text-[var(--yh-text-secondary)]">
          Pilih bahasa visual permukaan, border, radius, dan elevasi Yas-Hub (terpisah dari mode terang/gelap).
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {UI_STYLE_OPTIONS.map((option) => {
            const isSelected = mounted && appearance.uiStyle === option.value
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer flex-col rounded-[var(--yh-radius-card)] border p-4 transition-colors ${
                  isSelected
                    ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                    : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 hover:border-[var(--yh-border-strong)]"
                }`}
              >
                <UiStylePreview styleId={option.value} isDark={isDark} />
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="yas-hub-ui-style"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => {
                      setUiStyle(option.value)
                      announce(`Gaya antarmuka diubah ke ${option.label}.`)
                    }}
                    className="mt-1 h-4 w-4 accent-[var(--yh-accent)]"
                  />
                  <div className="flex-1">
                    <span className="font-semibold text-[var(--yh-text-primary)]">
                      {option.label}
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--yh-text-secondary)]">
                      {option.description}
                    </p>
                  </div>
                </div>
              </label>
            )
          })}
        </div>
      </section>

      {/* 2. Color Mode & Accent */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="studio-color-mode"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2 id="studio-color-mode" className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]">
            Mode Warna
          </h2>
          <p className="mb-4 text-sm text-[var(--yh-text-secondary)]">
            Terang, gelap Deep Navy, atau ikuti sistem.
          </p>
          <div className="space-y-2.5">
            {COLOR_MODE_OPTIONS.map((option) => {
              const isSelected = mounted && appearance.colorMode === option.value
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-[var(--yh-radius-control)] border p-3.5 transition-colors ${
                    isSelected
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="yas-hub-color-mode"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => {
                      setColorMode(option.value)
                      announce(`Mode warna diubah ke ${option.label}.`)
                    }}
                    className="mt-1 h-4 w-4 accent-[var(--yh-accent)]"
                  />
                  <span>
                    <span className="block text-sm font-medium text-[var(--yh-text-primary)]">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
                      {option.description}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </section>

        <section
          aria-labelledby="studio-accent-color"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2 id="studio-accent-color" className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]">
            Warna Aksen
          </h2>
          <p className="mb-4 text-sm text-[var(--yh-text-secondary)]">
            Menentukan warna tombol utama dan sorotan aktif.
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {ACCENT_OPTIONS.map((option) => {
              const isSelected = mounted && appearance.accentColor === option.value
              const swatch = isDark ? option.swatchDark : option.swatchLight
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-[var(--yh-radius-control)] border px-3 py-3 transition-colors ${
                    isSelected
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="yas-hub-accent"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => {
                      setAccentColor(option.value)
                      announce(`Warna aksen diubah ke ${option.label}.`)
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 rounded-full border border-black/10 dark:border-white/20 ${
                      isSelected
                        ? "ring-2 ring-[var(--yh-accent)] ring-offset-2 ring-offset-[var(--yh-bg-primary)]"
                        : ""
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="text-sm font-medium text-[var(--yh-text-primary)]">
                    {option.label}
                  </span>
                </label>
              )
            })}
          </div>
        </section>
      </div>

      {/* 3. Radius & Background Preference */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="studio-radius"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2 id="studio-radius" className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]">
            Radius Sudut
          </h2>
          <p className="mb-4 text-sm text-[var(--yh-text-secondary)]">
            Sesuaikan ketajaman sudut kartu dan kontrol.
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {BORDER_RADIUS_OPTIONS.map((option) => {
              const isSelected = mounted && appearance.borderRadius === option.value
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer flex-col rounded-[var(--yh-radius-control)] border p-3.5 transition-colors ${
                    isSelected
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="yas-hub-radius"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => {
                      setBorderRadius(option.value)
                      announce(`Radius sudut diubah ke ${option.label}.`)
                    }}
                    className="sr-only"
                  />
                  <span className="text-sm font-semibold text-[var(--yh-text-primary)]">
                    {option.label}
                  </span>
                  <span className="mt-1 text-xs text-[var(--yh-text-secondary)]">
                    {option.description}
                  </span>
                </label>
              )
            })}
          </div>
        </section>

        <section
          aria-labelledby="studio-background"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2 id="studio-background" className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]">
            Preferensi Latar
          </h2>
          <p className="mb-4 text-sm text-[var(--yh-text-secondary)]">
            Atur intensitas gradasi latar aplikasi.
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {BACKGROUND_STYLE_OPTIONS.map((option) => {
              const isSelected = mounted && appearance.backgroundStyle === option.value
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer flex-col rounded-[var(--yh-radius-control)] border p-3.5 transition-colors ${
                    isSelected
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="yas-hub-background"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => {
                      setBackgroundStyle(option.value)
                      announce(`Latar diubah ke ${option.label}.`)
                    }}
                    className="sr-only"
                  />
                  <span className="text-sm font-semibold text-[var(--yh-text-primary)]">
                    {option.label}
                  </span>
                  <span className="mt-1 text-xs text-[var(--yh-text-secondary)]">
                    {option.description}
                  </span>
                </label>
              )
            })}
          </div>
        </section>
      </div>

      {/* 4. Density & Animation */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="studio-density"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2 id="studio-density" className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]">
            Kepadatan Antarmuka
          </h2>
          <p className="mb-4 text-sm text-[var(--yh-text-secondary)]">
            Mengatur jarak antar-elemen dan padding kartu.
          </p>
          <div className="space-y-2.5">
            {DENSITY_OPTIONS.map((option) => {
              const isSelected = mounted && appearance.density === option.value
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-[var(--yh-radius-control)] border p-3.5 transition-colors ${
                    isSelected
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="yas-hub-density"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => {
                      setDensity(option.value)
                      announce(`Kepadatan diubah ke ${option.label}.`)
                    }}
                    className="mt-1 h-4 w-4 accent-[var(--yh-accent)]"
                  />
                  <span>
                    <span className="block text-sm font-medium text-[var(--yh-text-primary)]">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
                      {option.description}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </section>

        <section
          aria-labelledby="studio-animation"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2 id="studio-animation" className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]">
            Animasi & Gerakan
          </h2>
          <p className="mb-4 text-sm text-[var(--yh-text-secondary)]">
            Kontrol intensitas transisi (Mati / Dikurangi / Normal).
          </p>
          <div className="space-y-2.5">
            {ANIMATION_OPTIONS.map((option) => {
              const isSelected = mounted && appearance.animation === option.value
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-[var(--yh-radius-control)] border p-3.5 transition-colors ${
                    isSelected
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="yas-hub-animation"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => {
                      setAnimation(option.value)
                      announce(`Mode animasi diubah ke ${option.label}.`)
                    }}
                    className="mt-1 h-4 w-4 accent-[var(--yh-accent)]"
                  />
                  <span>
                    <span className="block text-sm font-medium text-[var(--yh-text-primary)]">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
                      {option.description}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
