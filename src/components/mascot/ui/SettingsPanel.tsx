/**
 * SettingsPanel Component
 * Mascot customization panel with character selection, size, opacity, activity level
 */

import type { MascotConfig } from "../types";
import { CHARACTERS } from "../characters";

interface SettingsPanelProps {
  visible: boolean;
  config: MascotConfig;
  onClose: () => void;
  onSelectCharacter: (id: string) => void;
  onSetPosition: (pos: MascotConfig["position"]) => void;
  onSetSize: (size: MascotConfig["size"]) => void;
  onSetOpacity: (opacity: number) => void;
  onSetActivityLevel: (level: MascotConfig["activityLevel"]) => void;
  onToggleQuietMode: () => void;
  onToggleSpeech: () => void;
}

const POSITIONS: Array<{ value: MascotConfig["position"]; label: string }> = [
  { value: "bottom-left", label: "Kiri Bawah" },
  { value: "bottom-right", label: "Kanan Bawah" },
  { value: "top-left", label: "Kiri Atas" },
  { value: "top-right", label: "Kanan Atas" },
];

const SIZES: Array<{ value: MascotConfig["size"]; label: string }> = [
  { value: "small", label: "Kecil" },
  { value: "medium", label: "Sedang" },
  { value: "large", label: "Besar" },
];

const ACTIVITY_LEVELS: Array<{ value: MascotConfig["activityLevel"]; label: string }> = [
  { value: "low", label: "Rendah" },
  { value: "medium", label: "Sedang" },
  { value: "high", label: "Tinggi" },
];

export function SettingsPanel({
  visible,
  config,
  onClose,
  onSelectCharacter,
  onSetPosition,
  onSetSize,
  onSetOpacity,
  onSetActivityLevel,
  onToggleQuietMode,
  onToggleSpeech,
}: SettingsPanelProps) {
  if (!visible) return null;

  return (
    <div
      className="fixed z-[60] bottom-6 left-6 w-64 pointer-events-auto bg-[var(--yh-bg-card)] border border-[var(--yh-border-surface)] rounded-[var(--yh-radius-card)] shadow-[var(--yh-shadow-card)] p-4"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-[var(--yh-text-primary)]">
          Pengaturan Mascot
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded-[var(--yh-radius-control)] p-1 hover:bg-[var(--yh-accent-soft)] text-[var(--yh-text-secondary)] hover:text-[var(--yh-accent-text)]"
          aria-label="Tutup pengaturan"
        >
          ✕
        </button>
      </div>

      {/* Character selection */}
      <div className="mb-4">
        <p className="text-xs font-medium text-[var(--yh-text-secondary)] mb-2">
          Karakter
        </p>
        <div className="flex gap-2">
          {Object.values(CHARACTERS).map((char) => (
            <button
              key={char.id}
              type="button"
              onClick={() => onSelectCharacter(char.id)}
              className={`rounded-[var(--yh-radius-control)] p-2 border transition-colors ${
                config.characterId === char.id
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                  : "border-[var(--yh-border-surface)] hover:border-[var(--yh-accent)]"
              }`}
              title={char.name}
            >
              {char.imageUrl ? (
                <img
                  src={char.imageUrl}
                  alt={char.name}
                  draggable={false}
                  className="w-8 h-8 object-contain select-none"
                />
              ) : (
                <div
                  dangerouslySetInnerHTML={{ __html: char.svg }}
                  className="w-8 h-8"
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Position selection */}
      <div className="mb-4">
        <p className="text-xs font-medium text-[var(--yh-text-secondary)] mb-2">
          Posisi
        </p>
        <div className="flex gap-2">
          {POSITIONS.map((pos) => (
            <button
              key={pos.value}
              type="button"
              onClick={() => onSetPosition(pos.value)}
              className={`rounded-[var(--yh-radius-control)] p-2 border text-xs transition-colors ${
                config.position === pos.value
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                  : "border-[var(--yh-border-surface)] hover:border-[var(--yh-accent)]"
              }`}
            >
              {pos.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size selection */}
      <div className="mb-4">
        <p className="text-xs font-medium text-[var(--yh-text-secondary)] mb-2">
          Ukuran
        </p>
        <div className="flex gap-2">
          {SIZES.map((size) => (
            <button
              key={size.value}
              type="button"
              onClick={() => onSetSize(size.value)}
              className={`rounded-[var(--yh-radius-control)] p-2 border text-xs transition-colors ${
                config.size === size.value
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                  : "border-[var(--yh-border-surface)] hover:border-[var(--yh-accent)]"
              }`}
            >
              {size.label}
            </button>
          ))}
        </div>
      </div>

      {/* Activity level */}
      <div className="mb-4">
        <p className="text-xs font-medium text-[var(--yh-text-secondary)] mb-2">
          Aktivitas
        </p>
        <div className="flex gap-2">
          {ACTIVITY_LEVELS.map((level) => (
            <button
              key={level.value}
              type="button"
              onClick={() => onSetActivityLevel(level.value)}
              className={`rounded-[var(--yh-radius-control)] p-2 border text-xs transition-colors ${
                config.activityLevel === level.value
                  ? "border-[var(--yh-accent)] bg-[var(--yh-accent-soft)]"
                  : "border-[var(--yh-border-surface)] hover:border-[var(--yh-accent)]"
              }`}
            >
              {level.label}
            </button>
          ))}
        </div>
      </div>

      {/* Opacity slider */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-medium text-[var(--yh-text-secondary)]">
            Opacity
          </p>
          <span className="text-xs text-[var(--yh-text-muted)]">
            {config.opacity}%
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="10"
          value={config.opacity}
          onChange={(e) => onSetOpacity(Number(e.target.value))}
          className="w-full h-1 bg-[var(--yh-border-surface)] rounded-lg appearance-none cursor-pointer"
        />
      </div>

      {/* Toggle switches */}
      <div className="mb-4 space-y-2">
        <label className="flex items-center gap-2 cursor-pointer text-xs text-[var(--yh-text-secondary)]">
          <input
            type="checkbox"
            checked={config.quietMode}
            onChange={onToggleQuietMode}
            className="rounded border-[var(--yh-border-surface)] text-[var(--yh-accent)] focus:ring-[var(--yh-accent)]"
          />
          Mode Tenang
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-xs text-[var(--yh-text-secondary)]">
          <input
            type="checkbox"
            checked={config.speechEnabled}
            onChange={onToggleSpeech}
            className="rounded border-[var(--yh-border-surface)] text-[var(--yh-accent)] focus:ring-[var(--yh-accent)]"
          />
          Bicara
        </label>
      </div>
    </div>
  );
}
