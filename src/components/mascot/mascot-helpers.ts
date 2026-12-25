export const MASCOT_WIDTH = 180;
export const MASCOT_HEIGHT = 260;
export const SNAP_THRESHOLD = 48;
export const DRAG_THRESHOLD = 6;
export const DOUBLE_TAP_MS = 320;
export const LONG_PRESS_MS = 520;
export const SLEEP_AFTER_MS = 5 * 60 * 1000;
export const CHATTER_MIN_MS = 2 * 60 * 1000;
export const CHATTER_MAX_MS = 4 * 60 * 1000;
export const POSITION_STORAGE_KEY = "yas-hub:mascot:position";
export const SETTINGS_STORAGE_KEY = "yas-hub:mascot:settings";
export const MASCOT_SETTINGS_EVENT = "yas-hub:mascot:settings-change";
export const MASCOT_POSITION_RESET_EVENT = "yas-hub:mascot:reset-position";

export interface Position {
  x: number;
  y: number;
}

export type MascotSize = "small" | "medium" | "large";

export const MASCOT_SIZES: readonly MascotSize[] = ["small", "medium", "large"];

/** Faktor skala visual maskot untuk tiap ukuran. */
export const MASCOT_SIZE_SCALE: Record<MascotSize, number> = {
  small: 0.75,
  medium: 1,
  large: 1.3,
};

export interface MascotSettings {
  hidden: boolean;
  muted: boolean;
  chatter: boolean;
  size: MascotSize;
}

export type ReleaseGesture = "drag" | "double-tap" | "tap" | "none";

export function clampPosition(
  x: number,
  y: number,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number
): Position {
  const maxX = Math.max(0, viewportWidth - width);
  const maxY = Math.max(0, viewportHeight - height);
  return {
    x: Math.max(0, Math.min(maxX, Math.round(x))),
    y: Math.max(0, Math.min(maxY, Math.round(y))),
  };
}

export function defaultPosition(
  viewportWidth: number,
  viewportHeight: number,
  width = MASCOT_WIDTH,
  height = MASCOT_HEIGHT
): Position {
  return clampPosition(
    viewportWidth - width,
    viewportHeight - height,
    width,
    height,
    viewportWidth,
    viewportHeight
  );
}

export function snapPosition(
  position: Position,
  width: number,
  viewportWidth: number,
  threshold = SNAP_THRESHOLD
): Position {
  const maxX = Math.max(0, viewportWidth - width);
  let x = position.x;
  if (x < threshold) x = 0;
  else if (x > maxX - threshold) x = maxX;
  return { x, y: position.y };
}

export function classifyPointerRelease({
  moved,
  longPressFired,
  now,
  lastTapAt,
  doubleTapMs = DOUBLE_TAP_MS,
}: {
  moved: boolean;
  longPressFired: boolean;
  now: number;
  lastTapAt: number;
  doubleTapMs?: number;
}): ReleaseGesture {
  if (moved) return "drag";
  if (longPressFired) return "none";
  if (lastTapAt > 0 && now - lastTapAt <= doubleTapMs) return "double-tap";
  return "tap";
}

export function shouldSleep(
  now: number,
  lastInteractionAt: number,
  sleepAfterMs = SLEEP_AFTER_MS
): boolean {
  return now - lastInteractionAt >= sleepAfterMs;
}

export function parseStoredPosition(raw: string | null): Position | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Position> | null;
    if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
      return { x: parsed.x as number, y: parsed.y as number };
    }
  } catch {
    // Ignore malformed storage.
  }
  return null;
}

export function parseMascotSettings(raw: string | null): MascotSettings {
  const defaults: MascotSettings = {
    hidden: false,
    muted: false,
    chatter: true,
    size: "medium",
  };
  if (!raw) return defaults;
  try {
    const parsed = JSON.parse(raw) as Partial<MascotSettings> | null;
    if (!parsed || typeof parsed !== "object") return defaults;
    return {
      hidden: parsed.hidden === true,
      muted: parsed.muted === true,
      chatter: parsed.chatter !== false,
      size:
        parsed.size === "small" || parsed.size === "large" || parsed.size === "medium"
          ? parsed.size
          : "medium",
    };
  } catch {
    return defaults;
  }
}

/**
 * Sumber setelan maskot untuk `useSyncExternalStore`.
 * Setelan berubah lewat tab lain (event "storage") atau halaman pengaturan
 * (event MASCOT_SETTINGS_EVENT). Dengan cara ini komponen tidak perlu
 * memanggil setState di dalam effect saat pertama dimuat.
 */
export function subscribeMascotSettings(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === SETTINGS_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(MASCOT_SETTINGS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(MASCOT_SETTINGS_EVENT, onChange);
  };
}

/** Nilai mentah setelan tersimpan. String dipakai agar snapshot stabil. */
export function readMascotSettingsRaw(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Snapshot saat server render: belum ada setelan tersimpan. */
export function getServerMascotSettingsRaw(): string {
  return "";
}
