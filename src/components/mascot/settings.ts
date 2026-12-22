import {
  DEFAULT_CHARACTER_ID,
  isCharacterId,
  type MascotCharacterId,
} from "./characters";

export interface MascotPosition {
  x: number;
  y: number;
}

export interface MascotSettings {
  enabled: boolean;
  characterId: MascotCharacterId;
  scale: number;
  position: MascotPosition | null;
  voiceEnabled: boolean;
  voiceVolume: number;
}

export const MASCOT_SETTINGS_STORAGE_KEY = "yas-hub:mascot:settings";
export const MASCOT_SCALE_MIN = 0.75;
export const MASCOT_SCALE_MAX = 1.5;
export const MASCOT_SCALE_STEP = 0.05;
export const MASCOT_VOLUME_MIN = 0;
export const MASCOT_VOLUME_MAX = 1;
export const MASCOT_VOLUME_STEP = 0.05;

export const DEFAULT_MASCOT_SETTINGS: MascotSettings = {
  enabled: true,
  characterId: DEFAULT_CHARACTER_ID,
  scale: 1,
  position: null,
  voiceEnabled: true,
  voiceVolume: 0.7,
};

type Listener = () => void;

const listeners = new Set<Listener>();
let cachedRaw: string | null | undefined = undefined;
let cachedSettings: MascotSettings = DEFAULT_MASCOT_SETTINGS;

function clampScale(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MASCOT_SETTINGS.scale;
  const clamped = Math.min(MASCOT_SCALE_MAX, Math.max(MASCOT_SCALE_MIN, value));
  return Math.round(clamped * 100) / 100;
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MASCOT_SETTINGS.voiceVolume;
  const clamped = Math.min(MASCOT_VOLUME_MAX, Math.max(MASCOT_VOLUME_MIN, value));
  return Math.round(clamped * 100) / 100;
}

function sanitizePosition(value: unknown): MascotPosition | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Partial<Record<keyof MascotPosition, unknown>>;
  if (typeof source.x !== "number" || typeof source.y !== "number") return null;
  if (!Number.isFinite(source.x) || !Number.isFinite(source.y)) return null;
  return {
    x: Math.max(0, Math.round(source.x)),
    y: Math.max(0, Math.round(source.y)),
  };
}

export function sanitizeMascotSettings(value: unknown): MascotSettings {
  const source =
    value && typeof value === "object" ? (value as Partial<Record<keyof MascotSettings, unknown>>) : {};
  return {
    enabled:
      typeof source.enabled === "boolean"
        ? source.enabled
        : DEFAULT_MASCOT_SETTINGS.enabled,
    characterId: isCharacterId(source.characterId)
      ? source.characterId
      : DEFAULT_MASCOT_SETTINGS.characterId,
    scale:
      typeof source.scale === "number"
        ? clampScale(source.scale)
        : DEFAULT_MASCOT_SETTINGS.scale,
    position: sanitizePosition(source.position),
    voiceEnabled:
      typeof source.voiceEnabled === "boolean"
        ? source.voiceEnabled
        : DEFAULT_MASCOT_SETTINGS.voiceEnabled,
    voiceVolume:
      typeof source.voiceVolume === "number"
        ? clampVolume(source.voiceVolume)
        : DEFAULT_MASCOT_SETTINGS.voiceVolume,
  };
}

function parseSettings(raw: string | null): MascotSettings {
  if (!raw) return DEFAULT_MASCOT_SETTINGS;
  try {
    return sanitizeMascotSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_MASCOT_SETTINGS;
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

function handleStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== MASCOT_SETTINGS_STORAGE_KEY) return;
  cachedRaw = undefined;
  emit();
}

export function getMascotSettings(): MascotSettings {
  if (typeof window === "undefined") return cachedSettings;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(MASCOT_SETTINGS_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSettings = parseSettings(raw);
  }
  return cachedSettings;
}

export function setMascotSettings(patch: Partial<MascotSettings>): MascotSettings {
  const next = sanitizeMascotSettings({ ...getMascotSettings(), ...patch });
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedSettings = next;
  try {
    window.localStorage.setItem(MASCOT_SETTINGS_STORAGE_KEY, serialized);
  } catch {
    // Storage can be unavailable (private mode/quota); keep the in-memory value.
  }
  emit();
  return next;
}

export function subscribeMascotSettings(listener: Listener): () => void {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}
