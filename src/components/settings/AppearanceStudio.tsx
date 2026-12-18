"use client"

import { useState } from "react"
import { useAppearance } from "@/app/providers"
import {
  ACCENT_OPTIONS,
  ANIMATION_OPTIONS,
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
    {
      canvas: string
      card: string
      bar: string
      chip: string
    }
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

export default function AppearanceStudio() {
  const {
    appearance,
    resolvedTheme,
    mounted,
    setColorMode,
    setUiStyle,
    setAccentColor,
    setDensity,
    setAnimation,
    resetAppearance,
  } = useAppearance()
  const [statusMessage, setStatusMessage] = useState("")

  const announce = (message: string) => {
    setStatusMessage(message)
  }

  const handleReset = () => {
    resetAppearance()
    announce("Pengaturan tampilan dikembalikan ke default (Glass, Teal, Comfortable, Sistem).")
  }

  const isDark = resolvedTheme === "dark"

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-5 shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]">
        <div>
          <p className="text-sm font-medium text-[var(--yh-text-primary)]">
            Pratinjau Langsung Aktif
          </p>
          <p className="mt-0.5 text-xs text-[var(--yh-text-secondary)]">
            Setiap perubahan langsung diterapkan dan disimpan otomatis di browser.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-border-strong)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          Reset ke Default
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] px-4 py-3 text-sm font-medium text-[var(--yh-accent-text)]"
        >
          {statusMessage}
        </div>
      )}

      {/* 1. UI Style Presets */}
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
          Pilih bahasa visual permukaan, border, radius, dan elevasi Yas-Hub.
        </p>

        <fieldset>
          <legend className="sr-only">Pilih gaya antarmuka Yas-Hub</legend>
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
                      className="mt-1 h-4 w-4 accent-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--yh-text-primary)]">
                          {option.label}
                        </span>
                        {option.value === "glass" && (
                          <span className="rounded-full bg-[var(--yh-accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--yh-accent-text)]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--yh-text-secondary)]">
                        {option.description}
                      </p>
                    </div>
                  </div>
                </label>
              )
            })}
          </div>
        </fieldset>
      </section>

      {/* 2. Color Mode */}
      <section
        aria-labelledby="studio-color-mode"
        className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
      >
        <h2
          id="studio-color-mode"
          className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]"
        >
          Mode Warna
        </h2>
        <p className="mb-5 text-sm text-[var(--yh-text-secondary)]">
          Pilih tema terang, gelap Deep Navy, atau ikuti pengaturan perangkat.
        </p>

        <fieldset>
          <legend className="sr-only">Pilih mode warna Yas-Hub</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {COLOR_MODE_OPTIONS.map((option) => {
              const isSelected = mounted && appearance.colorMode === option.value
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-[var(--yh-radius-control)] border p-4 transition-colors ${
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
                    className="mt-1 h-4 w-4 accent-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
                  />
                  <span>
                    <span className="block font-medium text-[var(--yh-text-primary)]">
                      {option.label}
                    </span>
                    <span className="mt-1 block text-xs text-[var(--yh-text-secondary)]">
                      {option.description}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      </section>

      {/* 3. Accent Color */}
      <section
        aria-labelledby="studio-accent-color"
        className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
      >
        <h2
          id="studio-accent-color"
          className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]"
        >
          Warna Aksen
        </h2>
        <p className="mb-5 text-sm text-[var(--yh-text-secondary)]">
          Menentukan warna utama tombol, indikator aktif, dan sorotan interaktif.
        </p>

        <fieldset>
          <legend className="sr-only">Pilih warna aksen Yas-Hub</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {ACCENT_OPTIONS.map((option) => {
              const isSelected =
                mounted && appearance.accentColor === option.value
              const swatch = isDark ? option.swatchDark : option.swatchLight
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-[var(--yh-radius-control)] border px-3.5 py-3 transition-colors ${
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
                      isSelected ? "ring-2 ring-[var(--yh-accent)] ring-offset-2 ring-offset-[var(--yh-bg-primary)]" : ""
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
        </fieldset>
      </section>

      {/* 4. Density & Animation */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="studio-density"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2
            id="studio-density"
            className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]"
          >
            Kepadatan Antarmuka
          </h2>
          <p className="mb-5 text-sm text-[var(--yh-text-secondary)]">
            Mengatur jarak antar-elemen dan padding kartu.
          </p>

          <fieldset>
            <legend className="sr-only">Pilih kepadatan antarmuka</legend>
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
                      className="mt-1 h-4 w-4 accent-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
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
          </fieldset>
        </section>

        <section
          aria-labelledby="studio-animation"
          className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
        >
          <h2
            id="studio-animation"
            className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]"
          >
            Animasi & Gerakan
          </h2>
          <p className="mb-5 text-sm text-[var(--yh-text-secondary)]">
            Kontrol intensitas transisi agar nyaman dan hemat daya.
          </p>

          <fieldset>
            <legend className="sr-only">Pilih mode animasi</legend>
            <div className="space-y-2.5">
              {ANIMATION_OPTIONS.map((option) => {
                const isSelected =
                  mounted && appearance.animation === option.value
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
                      className="mt-1 h-4 w-4 accent-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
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
          </fieldset>
        </section>
      </div>
    </div>
  )
}
