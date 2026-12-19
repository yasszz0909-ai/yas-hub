export type SkinId =
  | "clean"
  | "glass"
  | "brutal"
  | "neumorph"
  | "editorial"
  | "terminal"

export const SKIN_STORAGE_KEY = "yh-skin"

export const DEFAULT_SKIN: SkinId = "glass"

export const SKIN_IDS: readonly SkinId[] = [
  "clean",
  "glass",
  "brutal",
  "neumorph",
  "editorial",
  "terminal",
] as const

export interface SkinPreset {
  id: SkinId
  name: string
  tagline: string
  colorScheme: "light" | "dark"
  radiusLabel: string
  fontLabel: string
  sampleHeading: string
  sampleBody: string
}

export const SKIN_PRESETS: readonly SkinPreset[] = [
  {
    id: "clean",
    name: "Clean Modern SaaS",
    tagline: "Latar terang bersih, kartu putih border halus, bayangan lembut.",
    colorScheme: "light",
    radiusLabel: "12px",
    fontLabel: "Plus Jakarta Sans + Inter",
    sampleHeading: "Ruang Kerja",
    sampleBody: "Ringkas & jernih",
  },
  {
    id: "glass",
    name: "Glassmorphism / Spatial OS",
    tagline: "Gradien gelap halus, kaca blur 16px, border tipis mengilap.",
    colorScheme: "dark",
    radiusLabel: "24px",
    fontLabel: "Plus Jakarta Sans + Inter",
    sampleHeading: "Spatial Hub",
    sampleBody: "Lapisan translusen",
  },
  {
    id: "brutal",
    name: "Neo-Brutalism",
    tagline: "Kontras tinggi, border hitam 3px, bayangan solid tanpa blur.",
    colorScheme: "light",
    radiusLabel: "0px",
    fontLabel: "Space Grotesk + JetBrains Mono",
    sampleHeading: "BOLD GRID",
    sampleBody: "Tajam & ekspresif",
  },
  {
    id: "neumorph",
    name: "Neumorphism / Soft UI",
    tagline: "Monokrom abu-abu lembut dengan dua bayangan berlawanan.",
    colorScheme: "light",
    radiusLabel: "18px",
    fontLabel: "Plus Jakarta Sans + Inter",
    sampleHeading: "Soft Touch",
    sampleBody: "Kedalaman halus",
  },
  {
    id: "editorial",
    name: "Bento / Editorial Grid",
    tagline: "Kertas ivory hangat, tinta gelap, 1 aksen tegas, serif klasik.",
    colorScheme: "light",
    radiusLabel: "4px",
    fontLabel: "Playfair Display + Plus Jakarta Sans",
    sampleHeading: "Edisi Jurnal",
    sampleBody: "Elegan & terstruktur",
  },
  {
    id: "terminal",
    name: "Retro Terminal / Cyberpunk",
    tagline: "Hitam pekat, neon hijau & cyan, border putus-putus monospace.",
    colorScheme: "dark",
    radiusLabel: "0px",
    fontLabel: "JetBrains Mono",
    sampleHeading: "SYS_CORE",
    sampleBody: "Mode terminal aktif",
  },
] as const

export function isValidSkinId(value: unknown): value is SkinId {
  return typeof value === "string" && SKIN_IDS.includes(value as SkinId)
}

export function getSkinPreset(id: SkinId): SkinPreset {
  return SKIN_PRESETS.find((preset) => preset.id === id) ?? SKIN_PRESETS[1]
}
