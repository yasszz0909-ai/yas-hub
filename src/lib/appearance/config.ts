export const COLOR_MODES = ["light", "dark", "system"] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const UI_STYLES = [
  "modern",
  "glass",
  "minimal",
  "bento",
  "gradient",
] as const;
export type UiStyle = (typeof UI_STYLES)[number];

const LEGACY_UI_STYLE_MAP: Readonly<Record<string, UiStyle>> = Object.freeze({
  aurora: "gradient",
  solid: "modern",
});

export function migrateLegacyUiStyle(value: unknown): UiStyle | null {
  if (typeof value !== "string") return null;
  if ((UI_STYLES as readonly string[]).includes(value)) {
    return value as UiStyle;
  }
  return LEGACY_UI_STYLE_MAP[value] ?? null;
}

export const ACCENT_COLORS = ["teal", "violet", "blue", "rose", "green"] as const;
export type AccentColor = (typeof ACCENT_COLORS)[number];

export const INTERFACE_DENSITIES = [
  "compact",
  "comfortable",
  "spacious",
] as const;
export type InterfaceDensity = (typeof INTERFACE_DENSITIES)[number];

export const ANIMATION_MODES = ["on", "reduced", "off"] as const;
export type AnimationMode = (typeof ANIMATION_MODES)[number];

export const BORDER_RADIUS_MODES = ["sharp", "rounded", "pill"] as const;
export type BorderRadiusMode = (typeof BORDER_RADIUS_MODES)[number];

export const BACKGROUND_STYLES = ["default", "subtle", "plain"] as const;
export type BackgroundStyle = (typeof BACKGROUND_STYLES)[number];

export const APPEARANCE_STORAGE_KEY = "yas-hub-appearance";
export const LEGACY_THEME_STORAGE_KEY = "theme";
export const APPEARANCE_VERSION = 1 as const;

export interface AppearancePreferences {
  version: typeof APPEARANCE_VERSION;
  colorMode: ColorMode;
  uiStyle: UiStyle;
  accentColor: AccentColor;
  density: InterfaceDensity;
  animation: AnimationMode;
  borderRadius: BorderRadiusMode;
  backgroundStyle: BackgroundStyle;
}

export const DEFAULT_APPEARANCE: Readonly<AppearancePreferences> =
  Object.freeze({
    version: APPEARANCE_VERSION,
    colorMode: "system",
    uiStyle: "glass",
    accentColor: "teal",
    density: "comfortable",
    animation: "on",
    borderRadius: "rounded",
    backgroundStyle: "default",
  });

export interface AppearanceOption<T extends string> {
  value: T;
  label: string;
  description: string;
}

export const COLOR_MODE_OPTIONS: readonly AppearanceOption<ColorMode>[] =
  Object.freeze([
    {
      value: "light",
      label: "Terang",
      description: "Tampilan terang dengan kontras bersih.",
    },
    {
      value: "dark",
      label: "Gelap",
      description: "Tampilan gelap Deep Navy untuk kenyamanan mata.",
    },
    {
      value: "system",
      label: "Sistem",
      description: "Mengikuti preferensi tema perangkat Anda.",
    },
  ]);

export const UI_STYLE_OPTIONS: readonly AppearanceOption<UiStyle>[] =
  Object.freeze([
    {
      value: "modern",
      label: "Modern",
      description:
        "Permukaan tegas kontemporer dengan kontras jelas dan sudut presisi.",
    },
    {
      value: "glass",
      label: "Glass",
      description:
        "Permukaan kaca semi-transparan dengan blur ringan dan sudut modern.",
    },
    {
      value: "minimal",
      label: "Minimal",
      description:
        "Bersih, datar, dan minim dekorasi dengan fokus penuh pada konten.",
    },
    {
      value: "bento",
      label: "Bento",
      description:
        "Kartu modular berstruktur grid dengan radius lembut dan batas halus.",
    },
    {
      value: "gradient",
      label: "Gradient",
      description:
        "Nuansa futuristik dengan latar gradasi bercahaya dan halo aksen halus.",
    },
  ]);

export interface AccentOption extends AppearanceOption<AccentColor> {
  swatchLight: string;
  swatchDark: string;
}

export const ACCENT_OPTIONS: readonly AccentOption[] = Object.freeze([
  {
    value: "teal",
    label: "Teal",
    description: "Electric Teal khas Yas-Hub.",
    swatchLight: "#0F766E",
    swatchDark: "#14B8A6",
  },
  {
    value: "violet",
    label: "Violet",
    description: "Neon Violet modern dan elegan.",
    swatchLight: "#6D28D9",
    swatchDark: "#8B5CF6",
  },
  {
    value: "blue",
    label: "Blue",
    description: "Blue Accent presisi dan profesional.",
    swatchLight: "#1D4ED8",
    swatchDark: "#3B82F6",
  },
  {
    value: "rose",
    label: "Rose",
    description: "Aksen Rose hangat dan ekspresif.",
    swatchLight: "#BE123C",
    swatchDark: "#F43F5E",
  },
  {
    value: "green",
    label: "Green",
    description: "Emerald Green segar dan seimbang.",
    swatchLight: "#047857",
    swatchDark: "#10B981",
  },
]);

export const DENSITY_OPTIONS: readonly AppearanceOption<InterfaceDensity>[] =
  Object.freeze([
    {
      value: "compact",
      label: "Compact",
      description: "Jarak lebih rapat untuk menampilkan lebih banyak informasi.",
    },
    {
      value: "comfortable",
      label: "Comfortable",
      description: "Keseimbangan ruang standar untuk penggunaan harian.",
    },
    {
      value: "spacious",
      label: "Spacious",
      description: "Ruang napas lebih lega dan fokus visual maksimal.",
    },
  ]);

export const ANIMATION_OPTIONS: readonly AppearanceOption<AnimationMode>[] =
  Object.freeze([
    {
      value: "on",
      label: "Normal",
      description: "Transisi halus penuh (tetap menghormati preferensi OS).",
    },
    {
      value: "reduced",
      label: "Dikurangi",
      description: "Transisi singkat tanpa efek pergeseran posisi.",
    },
    {
      value: "off",
      label: "Mati",
      description: "Menonaktifkan animasi dan transisi buatan aplikasi.",
    },
  ]);

export const BORDER_RADIUS_OPTIONS: readonly AppearanceOption<BorderRadiusMode>[] =
  Object.freeze([
    {
      value: "sharp",
      label: "Tegas",
      description: "Sudut presisi bergaya teknis.",
    },
    {
      value: "rounded",
      label: "Halus",
      description: "Radius seimbang standar Yas-Hub.",
    },
    {
      value: "pill",
      label: "Membulat",
      description: "Sudut sangat lembut dan modern.",
    },
  ]);

export const BACKGROUND_STYLE_OPTIONS: readonly AppearanceOption<BackgroundStyle>[] =
  Object.freeze([
    {
      value: "default",
      label: "Bawaan Gaya",
      description: "Mengikuti kanvas latar dari gaya UI yang dipilih.",
    },
    {
      value: "subtle",
      label: "Aksen Halus",
      description: "Sentuhan cahaya lembut di sudut layar.",
    },
    {
      value: "plain",
      label: "Polos",
      description: "Latar solid bersih tanpa efek gradasi.",
    },
  ]);

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[]
): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

/**
 * Validates and normalizes untrusted appearance input (e.g. from localStorage)
 * into a safe AppearancePreferences object, falling back to DEFAULT_APPEARANCE
 * for any missing, unknown, or malformed fields.
 */
export function sanitizeAppearance(raw: unknown): AppearancePreferences {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_APPEARANCE };
  }

  const candidate = raw as Record<string, unknown>;

  return {
    version: APPEARANCE_VERSION,
    colorMode: isOneOf(candidate.colorMode, COLOR_MODES)
      ? candidate.colorMode
      : DEFAULT_APPEARANCE.colorMode,
    uiStyle:
      migrateLegacyUiStyle(candidate.uiStyle) ?? DEFAULT_APPEARANCE.uiStyle,
    accentColor: isOneOf(candidate.accentColor, ACCENT_COLORS)
      ? candidate.accentColor
      : DEFAULT_APPEARANCE.accentColor,
    density: isOneOf(candidate.density, INTERFACE_DENSITIES)
      ? candidate.density
      : DEFAULT_APPEARANCE.density,
    animation: isOneOf(candidate.animation, ANIMATION_MODES)
      ? candidate.animation
      : DEFAULT_APPEARANCE.animation,
    borderRadius: isOneOf(candidate.borderRadius, BORDER_RADIUS_MODES)
      ? candidate.borderRadius
      : DEFAULT_APPEARANCE.borderRadius,
    backgroundStyle: isOneOf(candidate.backgroundStyle, BACKGROUND_STYLES)
      ? candidate.backgroundStyle
      : DEFAULT_APPEARANCE.backgroundStyle,
  };
}
