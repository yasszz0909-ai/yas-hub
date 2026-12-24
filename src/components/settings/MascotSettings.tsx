"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  MASCOT_SIZES,
  MASCOT_POSITION_RESET_EVENT,
  MASCOT_SETTINGS_EVENT,
  POSITION_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  parseMascotSettings,
  type MascotSize,
  type MascotSettings as MascotSettingsValue,
} from "@/components/mascot/mascot-helpers";

const DEFAULTS: MascotSettingsValue = {
  hidden: false,
  muted: false,
  chatter: true,
  size: "medium",
};

const SIZE_LABELS: Record<MascotSize, string> = {
  small: "Kecil",
  medium: "Sedang",
  large: "Besar",
};

const toggleRowClass =
  "flex cursor-pointer items-start gap-3 rounded-[var(--yh-radius-control)] border p-3.5 transition-colors";
const toggleRowActive =
  "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]";
const toggleRowIdle =
  "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]";

export default function MascotSettings() {
  const [settings, setSettings] = useState<MascotSettingsValue>(DEFAULTS);

  useEffect(() => {
    try {
      setSettings(parseMascotSettings(window.localStorage.getItem(SETTINGS_STORAGE_KEY)));
    } catch {
      setSettings(DEFAULTS);
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === SETTINGS_STORAGE_KEY) {
        setSettings(parseMascotSettings(event.newValue));
      }
    };
    const onSettingsChange = (event: Event) => {
      const detail = (event as CustomEvent<Partial<MascotSettingsValue> | null>).detail;
      if (!detail || typeof detail !== "object") return;
      setSettings(parseMascotSettings(JSON.stringify(detail)));
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(MASCOT_SETTINGS_EVENT, onSettingsChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(MASCOT_SETTINGS_EVENT, onSettingsChange);
    };
  }, []);

  const update = (patch: Partial<MascotSettingsValue>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
    try {
      window.dispatchEvent(new CustomEvent(MASCOT_SETTINGS_EVENT, { detail: next }));
    } catch {
      // Ignore event errors.
    }
  };

  const resetPosition = () => {
    try {
      window.localStorage.removeItem(POSITION_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    try {
      window.dispatchEvent(new Event(MASCOT_POSITION_RESET_EVENT));
    } catch {
      // Ignore event errors.
    }
  };

  return (
    <section
      aria-labelledby="mascot-settings-heading"
      className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
    >
      <h2
        id="mascot-settings-heading"
        className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]"
      >
        Maskot
      </h2>
      <p className="mb-4 text-sm text-[var(--yh-text-secondary)]">
        Atur maskot Live2D. Semua pengaturan maskot ada di halaman ini.
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        <label
          className={`${toggleRowClass} ${
            !settings.hidden ? toggleRowActive : toggleRowIdle
          }`}
        >
          <input
            type="checkbox"
            checked={!settings.hidden}
            onChange={(event) => update({ hidden: !event.target.checked })}
            className="mt-1 h-4 w-4 accent-[var(--yh-accent)]"
          />
          <span>
            <span className="block text-sm font-medium text-[var(--yh-text-primary)]">
              Tampilkan maskot
            </span>
            <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
              Tampilkan atau sembunyikan maskot di layar.
            </span>
          </span>
        </label>

        <label
          className={`${toggleRowClass} ${
            !settings.muted ? toggleRowActive : toggleRowIdle
          }`}
        >
          <input
            type="checkbox"
            checked={!settings.muted}
            onChange={(event) => update({ muted: !event.target.checked })}
            className="mt-1 h-4 w-4 accent-[var(--yh-accent)]"
          />
          <span>
            <span className="block text-sm font-medium text-[var(--yh-text-primary)]">
              Suara maskot
            </span>
            <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
              Nyalakan atau matikan suara maskot.
            </span>
          </span>
        </label>

        <label
          className={`${toggleRowClass} ${
            settings.chatter ? toggleRowActive : toggleRowIdle
          }`}
        >
          <input
            type="checkbox"
            checked={settings.chatter}
            onChange={(event) => update({ chatter: event.target.checked })}
            className="mt-1 h-4 w-4 accent-[var(--yh-accent)]"
          />
          <span>
            <span className="block text-sm font-medium text-[var(--yh-text-primary)]">
              Obrolan otomatis
            </span>
            <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
              Izinkan maskot menyapa sendiri saat diam.
            </span>
          </span>
        </label>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-sm font-medium text-[var(--yh-text-primary)]">
          Ukuran maskot
        </p>
        <div role="group" aria-label="Ukuran maskot" className="inline-flex rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] p-1">
          {MASCOT_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={settings.size === size}
              onClick={() => update({ size })}
              className={`rounded-[var(--yh-radius-control)] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)] ${
                settings.size === size
                  ? "bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                  : "text-[var(--yh-text-secondary)] hover:text-[var(--yh-text-primary)]"
              }`}
            >
              {SIZE_LABELS[size]}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={resetPosition}
        className="mt-4 inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-3.5 py-2 text-xs font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-[var(--yh-accent)]"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Kembalikan posisi maskot
      </button>
    </section>
  );
}
