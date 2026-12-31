/**
 * Preferensi tampilan yang masih boleh dipilih user: hanya mode terang/gelap.
 * Tema (warna, background) sekarang permanen per mini app — lihat
 * `src/lib/theme/themes.ts` dan `src/styles/app-themes.css`.
 */

export const COLOR_MODES = ["light", "dark", "system"] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const APPEARANCE_STORAGE_KEY = "yas-hub-appearance";
export const LEGACY_THEME_STORAGE_KEY = "theme";
export const APPEARANCE_VERSION = 2 as const;

export interface AppearancePreferences {
  version: typeof APPEARANCE_VERSION;
  colorMode: ColorMode;
}

export const DEFAULT_APPEARANCE: Readonly<AppearancePreferences> =
  Object.freeze({
    version: APPEARANCE_VERSION,
    // Tema bawaan Yas-Hub: Dark Glassmorphism.
    colorMode: "dark",
  });

export function sanitizeAppearance(raw: unknown): AppearancePreferences {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_APPEARANCE };
  }
  const candidate = raw as Record<string, unknown>;
  const colorMode = (COLOR_MODES as readonly string[]).includes(
    String(candidate.colorMode)
  )
    ? (candidate.colorMode as ColorMode)
    : DEFAULT_APPEARANCE.colorMode;

  return { version: APPEARANCE_VERSION, colorMode };
}
