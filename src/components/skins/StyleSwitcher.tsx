"use client"

import { Check, RotateCcw } from "lucide-react"
import { SKIN_PRESETS, type SkinId } from "@/lib/skins/config"
import { useSkin } from "@/components/skins/SkinProvider"

export default function StyleSwitcher() {
  const { skin, setSkin, resetSkin, activePreset, mounted } = useSkin()

  return (
    <section aria-labelledby="style-switcher-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="style-switcher-heading" className="ui-heading text-xl font-bold">
            Pilih Style UI
          </h2>
          <p className="ui-muted mt-1 text-sm">
            Ganti nuansa visual seluruh aplikasi secara instan
            <span aria-hidden="true"> · </span>
            <span
              suppressHydrationWarning
              className="font-semibold text-[var(--text-primary)]"
            >
              {!mounted
                ? "Menyiapkan..."
                : activePreset
                  ? `Aktif: ${activePreset.name}`
                  : "Mode Studio Kustom aktif (pilih kartu untuk beralih ke preset)"}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={resetSkin}
          className="ui-button-secondary cursor-pointer text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Default
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SKIN_PRESETS.map((preset) => {
          const isActive = mounted && skin === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSkin(preset.id as SkinId)}
              aria-pressed={isActive}
              className="ui-surface ui-surface-interactive group flex w-full cursor-pointer flex-col overflow-hidden p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              style={
                isActive
                  ? {
                      outline: "2px solid var(--accent-primary)",
                      outlineOffset: "2px",
                    }
                  : undefined
              }
            >
              {/* Scoped live mini-preview rendered using each preset's exact CSS tokens */}
              <div
                data-skin={preset.id}
                aria-hidden="true"
                className="pointer-events-none mb-4 w-full overflow-hidden p-3"
                style={{
                  background: "var(--bg-app)",
                  border: "var(--border-style)",
                  borderRadius: "var(--radius-base)",
                }}
              >
                <div
                  className="flex flex-col gap-2 p-2.5"
                  style={{
                    background: "var(--bg-surface)",
                    border: "var(--border-style)",
                    borderRadius: "var(--radius-base)",
                    boxShadow: "var(--shadow-surface)",
                    backdropFilter: "var(--backdrop-effect)",
                    WebkitBackdropFilter: "var(--backdrop-effect)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="truncate text-sm font-bold"
                      style={{
                        color: "var(--text-primary)",
                        fontFamily: "var(--font-heading)",
                      }}
                    >
                      {preset.sampleHeading}
                    </span>
                    <span
                      className="inline-flex h-5 shrink-0 items-center px-2 text-[10px] font-bold"
                      style={{
                        background: "var(--accent-primary)",
                        color: "var(--accent-foreground)",
                        borderRadius: "var(--radius-control)",
                        fontFamily: "var(--font-heading)",
                      }}
                    >
                      CTA
                    </span>
                  </div>
                  <p
                    className="truncate text-[11px]"
                    style={{
                      color: "var(--text-secondary)",
                      fontFamily: "var(--font-body)",
                    }}
                  >
                    {preset.sampleBody}
                  </p>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <span
                      className="h-2.5 flex-1"
                      style={{
                        background: "var(--bg-surface-hover)",
                        borderRadius: "var(--radius-control)",
                        border: "var(--border-style)",
                      }}
                    />
                    <span
                      className="h-2.5 w-6"
                      style={{
                        background: "var(--accent-primary)",
                        borderRadius: "var(--radius-control)",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Preset Metadata */}
              <div className="flex items-start justify-between gap-2">
                <span className="ui-heading text-sm font-bold">
                  {preset.name}
                </span>
                {isActive && (
                  <span
                    aria-label="Sedang aktif"
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: "var(--accent-primary)",
                      color: "var(--accent-foreground)",
                    }}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                )}
              </div>

              <p className="ui-muted mt-1.5 text-xs leading-relaxed">
                {preset.tagline}
              </p>

              <p className="ui-muted mt-3 text-[11px] tabular-nums opacity-85">
                {preset.colorScheme === "dark" ? "Gelap" : "Terang"}
                <span aria-hidden="true"> · </span>
                Sudut {preset.radiusLabel}
                <span aria-hidden="true"> · </span>
                {preset.fontLabel}
              </p>
            </button>
          )
        })}
      </div>
    </section>
  )
}
