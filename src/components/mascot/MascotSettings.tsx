"use client";

import { CHARACTERS, CHARACTER_IDS } from "./characters";
import {
  MASCOT_SCALE_MAX,
  MASCOT_SCALE_MIN,
  MASCOT_SCALE_STEP,
  MASCOT_VOLUME_MAX,
  MASCOT_VOLUME_MIN,
  MASCOT_VOLUME_STEP,
} from "./settings";
import { useMascotSettings } from "./useMascotSettings";

export function MascotSettings() {
  const { settings, updateSettings } = useMascotSettings();
  const scalePercent = Math.round(settings.scale * 100);
  const volumePercent = Math.round(settings.voiceVolume * 100);
  const character = CHARACTERS[settings.characterId];

  return (
    <section
      aria-labelledby="mascot-settings-title"
      className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-[var(--yh-space-card)] shadow-[var(--yh-shadow-card)] backdrop-blur-[var(--yh-blur)]"
    >
      <h2
        id="mascot-settings-title"
        className="mb-1 text-xl font-bold text-[var(--yh-text-primary)]"
      >
        Maskot
      </h2>
      <p className="mb-5 text-sm text-[var(--yh-text-secondary)]">
        Atur karakter Live2D, suara, dan posisi maskot. Pilihan tersimpan otomatis
        di browser ini.
      </p>

      <div className="space-y-6">
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-4 transition-colors hover:border-[var(--yh-border-strong)]">
          <span>
            <span className="block text-sm font-semibold text-[var(--yh-text-primary)]">
              Tampilkan maskot
            </span>
            <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
              Matikan untuk menyembunyikan maskot dari semua halaman.
            </span>
          </span>
          <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(event) => updateSettings({ enabled: event.target.checked })}
              className="peer sr-only"
              aria-label="Tampilkan maskot"
            />
            <span
              aria-hidden="true"
              className="h-6 w-11 rounded-full bg-[var(--yh-border-strong)] transition-colors peer-checked:bg-[var(--yh-accent)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--yh-accent)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5"
            />
          </span>
        </label>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-[var(--yh-text-primary)]">
            Karakter
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {CHARACTER_IDS.map((id) => {
              const item = CHARACTERS[id];
              const selected = settings.characterId === id;
              return (
                <label
                  key={id}
                  className={`flex cursor-pointer items-center gap-3 rounded-[var(--yh-radius-control)] border p-4 transition-colors ${
                    selected
                      ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 hover:border-[var(--yh-border-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="yas-hub-mascot-character"
                    value={id}
                    checked={selected}
                    onChange={() => updateSettings({ characterId: id })}
                    className="h-4 w-4 accent-[var(--yh-accent)]"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold ${
                      selected
                        ? "bg-[var(--yh-accent)] text-[var(--yh-btn-primary-fg)]"
                        : "bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]"
                    }`}
                  >
                    {item.initial}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[var(--yh-text-primary)]">
                      {item.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
                      {item.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <label
              htmlFor="mascot-scale"
              className="text-sm font-semibold text-[var(--yh-text-primary)]"
            >
              Skala maskot
            </label>
            <span
              aria-live="polite"
              className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--yh-accent-text)]"
            >
              {scalePercent}%
            </span>
          </div>
          <input
            id="mascot-scale"
            type="range"
            min={MASCOT_SCALE_MIN}
            max={MASCOT_SCALE_MAX}
            step={MASCOT_SCALE_STEP}
            value={settings.scale}
            onChange={(event) => updateSettings({ scale: Number(event.target.value) })}
            className="w-full accent-[var(--yh-accent)]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-[var(--yh-text-secondary)]">
            <span>Kecil</span>
            <span>Sedang</span>
            <span>Besar</span>
          </div>
          <p className="mt-2 text-xs text-[var(--yh-text-secondary)]">
            Perubahan langsung terlihat pada maskot.
          </p>
        </div>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-[var(--yh-text-primary)]">
            Suara
          </legend>
          <div className="space-y-4 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-semibold text-[var(--yh-text-primary)]">
                  Suara maskot
                </span>
                <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
                  Putar klip suara saat maskot diketuk atau digeser. Teks tetap
                  muncul saat suara dimatikan.
                </span>
              </span>
              <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input
                  type="checkbox"
                  checked={settings.voiceEnabled}
                  onChange={(event) => updateSettings({ voiceEnabled: event.target.checked })}
                  className="peer sr-only"
                  aria-label="Aktifkan suara maskot"
                />
                <span
                  aria-hidden="true"
                  className="h-6 w-11 rounded-full bg-[var(--yh-border-strong)] transition-colors peer-checked:bg-[var(--yh-accent)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--yh-accent)]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5"
                />
              </span>
            </label>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="mascot-volume"
                  className="text-sm font-medium text-[var(--yh-text-primary)]"
                >
                  Volume
                </label>
                <span
                  aria-live="polite"
                  className="rounded-[var(--yh-radius-pill)] bg-[var(--yh-accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--yh-accent-text)]"
                >
                  {volumePercent}%
                </span>
              </div>
              <input
                id="mascot-volume"
                type="range"
                min={MASCOT_VOLUME_MIN}
                max={MASCOT_VOLUME_MAX}
                step={MASCOT_VOLUME_STEP}
                value={settings.voiceVolume}
                disabled={!settings.voiceEnabled}
                onChange={(event) =>
                  updateSettings({ voiceVolume: Number(event.target.value) })
                }
                className="w-full accent-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-50"
              />
              <p className="mt-2 text-xs text-[var(--yh-text-secondary)]">
                Suara baru berbunyi setelah Anda mengetuk atau menggeser maskot.
              </p>
            </div>
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 p-4">
          <span>
            <span className="block text-sm font-semibold text-[var(--yh-text-primary)]">
              Posisi maskot
            </span>
            <span className="mt-0.5 block text-xs text-[var(--yh-text-secondary)]">
              Geser maskot untuk memindahkannya. Posisi tersimpan otomatis.
            </span>
          </span>
          <button
            type="button"
            onClick={() => updateSettings({ position: null })}
            disabled={!settings.position}
            className="cursor-pointer rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--yh-text-primary)] transition-colors hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reset posisi
          </button>
        </div>

        <p className="text-xs text-[var(--yh-text-secondary)]">
          Suara {character.name}:{" "}
          <a
            href={character.voiceCredit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--yh-accent-text)] underline underline-offset-2"
          >
            {character.voiceCredit.name}（{character.voiceCredit.url}）
          </a>
        </p>
      </div>
    </section>
  );
}
