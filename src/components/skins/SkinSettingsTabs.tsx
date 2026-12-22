"use client"

import { useState } from "react"
import StyleSwitcher from "@/components/skins/StyleSwitcher"
import AppearanceStudio from "@/components/settings/AppearanceStudio"
import { MascotSettings } from "@/components/mascot/MascotSettings"

type SettingsTab = "skins" | "studio" | "mascot"

export default function SkinSettingsTabs() {
  const [tab, setTab] = useState<SettingsTab>("skins")

  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Mode pengaturan tampilan"
        className="ui-surface inline-flex flex-wrap gap-1 p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "skins"}
          onClick={() => setTab("skins")}
          className={
            tab === "skins"
              ? "ui-button cursor-pointer px-4 py-2 text-xs"
              : "cursor-pointer rounded-[var(--radius-control)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          }
        >
          Style UI (6 Preset)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "studio"}
          onClick={() => setTab("studio")}
          className={
            tab === "studio"
              ? "ui-button cursor-pointer px-4 py-2 text-xs"
              : "cursor-pointer rounded-[var(--radius-control)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          }
        >
          Studio Kustom & Cloud Sync
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "mascot"}
          onClick={() => setTab("mascot")}
          className={
            tab === "mascot"
              ? "ui-button cursor-pointer px-4 py-2 text-xs"
              : "cursor-pointer rounded-[var(--radius-control)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          }
        >
          Maskot
        </button>
      </div>

      {tab === "skins" && <StyleSwitcher />}
      {tab === "studio" && <AppearanceStudio />}
      {tab === "mascot" && <MascotSettings />}
    </div>
  )
}
