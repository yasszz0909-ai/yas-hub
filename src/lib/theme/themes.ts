/**
 * Tema permanen per mini app.
 *
 * Tema tidak dipilih user; ia ditentukan dari rute:
 *   /apps/anime-hub/** -> "anime"
 *   /apps/weather      -> "weather"
 * Halaman lain memakai tema netral "hub".
 *
 * Warna sebenarnya ada di `src/styles/app-themes.css` (`[data-app-theme="..."]`),
 * file ini hanya peta rute + metadata tema/aset.
 */

export type ThemeId =
  | "hub"
  | "anime"
  | "esloader"
  | "converter"
  | "pdf"
  | "qr"
  | "weather"
  | "shell";

export interface AppThemeBackground {
  /** Gambar latar utama, relatif terhadap /public. */
  image?: string;
  /** Gambar dekoratif tambahan untuk bagian tertentu. */
  decorations?: string[];
  /** Gradien dasar supaya tetap terbaca sebelum/tanpa gambar. */
  fallback: string;
}

export interface AppTheme {
  id: ThemeId;
  name: string;
  description: string;
  background: AppThemeBackground;
}

export const APP_THEMES: Record<ThemeId, AppTheme> = {
  hub: {
    id: "hub",
    name: "Yas Hub",
    description: "Tema netral untuk dashboard dan halaman umum.",
    background: {
      fallback: "radial-gradient(circle at 12% 8%, rgba(20, 184, 166, 0.12), transparent 42%)",
    },
  },
  anime: {
    id: "anime",
    name: "Tema Anime",
    description: "Nuansa anime untuk AnimeHub.",
    background: {
      image: "/backgrounds/anime/main.webp",
      decorations: [
        "/backgrounds/anime/hero.webp",
        "/backgrounds/anime/corner.webp",
      ],
      fallback:
        "linear-gradient(160deg, rgba(249, 115, 22, 0.22), rgba(139, 92, 246, 0.16) 55%, rgba(15, 23, 42, 0.2))",
    },
  },
  esloader: {
    id: "esloader",
    name: "Tema Neon Unduh",
    description: "Nuansa neon untuk ESLoader.",
    background: {
      fallback: "linear-gradient(160deg, rgba(34, 211, 238, 0.22), rgba(168, 85, 247, 0.18))",
    },
  },
  converter: {
    id: "converter",
    name: "Tema Utilitas Biru",
    description: "Nuansa bersih untuk File Converter.",
    background: {
      fallback: "linear-gradient(160deg, rgba(59, 130, 246, 0.18), rgba(14, 165, 233, 0.1))",
    },
  },
  pdf: {
    id: "pdf",
    name: "Tema Kertas",
    description: "Nuansa dokumen untuk PDF Tools.",
    background: {
      fallback: "linear-gradient(160deg, rgba(220, 38, 38, 0.14), rgba(248, 250, 252, 0.2))",
    },
  },
  qr: {
    id: "qr",
    name: "Tema Matriks",
    description: "Nuansa pola data untuk QR Generator.",
    background: {
      fallback: "linear-gradient(160deg, rgba(16, 185, 129, 0.16), rgba(15, 23, 42, 0.18))",
    },
  },
  weather: {
    id: "weather",
    name: "Tema Langit",
    description: "Nuansa langit untuk Weather.",
    background: {
      fallback: "linear-gradient(160deg, rgba(56, 189, 248, 0.25), rgba(250, 204, 21, 0.14))",
    },
  },
  shell: {
    id: "shell",
    name: "Tema Terminal",
    description: "Nuansa terminal untuk Shell.",
    background: {
      fallback: "linear-gradient(160deg, rgba(34, 197, 94, 0.16), rgba(2, 6, 23, 0.3))",
    },
  },
};

export const DEFAULT_THEME_ID: ThemeId = "hub";

const THEME_BY_SLUG: Record<string, ThemeId> = {
  "anime-hub": "anime",
  esloader: "esloader",
  "file-converter": "converter",
  "pdf-tools": "pdf",
  "qr-generator": "qr",
  weather: "weather",
  shell: "shell",
};

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(APP_THEMES, value);
}

export function themeIdForSlug(slug: string | null | undefined): ThemeId {
  if (!slug) return DEFAULT_THEME_ID;
  return THEME_BY_SLUG[slug] ?? DEFAULT_THEME_ID;
}

export function themeIdForPathname(pathname: string | null | undefined): ThemeId {
  if (!pathname) return DEFAULT_THEME_ID;
  const match = /^\/apps\/([^/?#]+)/.exec(pathname);
  if (!match) return DEFAULT_THEME_ID;
  let slug = match[1];
  try {
    slug = decodeURIComponent(slug);
  } catch {
    // slug rusak -> pakai apa adanya
  }
  return themeIdForSlug(slug);
}
