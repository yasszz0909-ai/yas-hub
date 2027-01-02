"use client";

import { useMemo, useSyncExternalStore } from "react";
import { RotateCcw } from "lucide-react";
import {
  MASCOT_POSITION_RESET_EVENT,
  MASCOT_SIZES,
  MASCOT_SETTINGS_EVENT,
  POSITION_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  getServerMascotSettingsRaw,
  parseMascotSettings,
  readMascotSettingsRaw,
  subscribeMascotSettings,
  type MascotSettings as MascotSettingsValue,
  type MascotSize,
} from "@/components/mascot/mascot-helpers";

const SIZE_LABELS: Record<MascotSize, string> = {
  small: "Kecil",
  medium: "Sedang",
  large: "Besar",
};

const toggleRowClass =
  "flex cursor-pointer items-start gap-3 rounded-[var(--yh-radius-control)] border p-3.5 transition-colors";
const toggleRowActive = "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]";
const toggleRowIdle =
  "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]";

export default function MascotSettings() {
  // Setelan dibaca langsung dari penyimpanan bersama, sehingga tidak perlu
  // menyalinnya ke state lewat effect setelah mount.
  const raw = useSyncExternalStore(
    subscribeMascotSettings,
    readMascotSettingsRaw,
    getServerMascotSettingsRaw
  );
  const settings = useMemo(() => parseMascotSettings(raw || null), [raw]);

  const update = (patch: Partial<MascotSettingsValue>) => {
    const next = { ...settings, ...patch };
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan galat penyimpanan.
    }
    try {
      window.dispatchEvent(
        new CustomEvent(MASCOT_SETTINGS_EVENT, { detail: next })
      );
    } catch {
      // Abaikan galat event.
    }
  };

  const resetPosition = () => {
    try {
      window.localStorage.removeItem(POSITION_STORAGE_KEY);
    } catch {
      // Abaikan galat penyimpanan.
    }
    try {
      window.dispatchEvent(new Event(MASCOT_POSITION_RESET_EVENT));
    } catch {
      // Abaikan galat event.
    }
  };

  return (
    <div>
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-2 text-sm font-medium text-[var(--yh-text-primary)]">
            Ukuran maskot
          </p>
          <div
            role="group"
            aria-label="Ukuran maskot"
            className="inline-flex rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-1"
          >
            {MASCOT_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={settings.size === size}
                onClick={() => update({ size })}
                className={`rounded-[var(--yh-radius-control)] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] ${
                  settings.size === size
                    ? "bg-[var(--yh-accent)] text-[var(--yh-accent-fg)]"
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
          className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-3.5 py-2 text-xs font-medium text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Kembalikan posisi maskot
        </button>
      </div>
    </div>
  );
}
