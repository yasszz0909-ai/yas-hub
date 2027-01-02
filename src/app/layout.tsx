import type { Metadata, Viewport } from "next"
import DrawerState from "@/components/DrawerState"
import VisitTracker from "@/components/VisitTracker"
import MaintenancePage from "@/app/maintenance/page"
import Script from "next/script"
import {
  Geist,
  Geist_Mono,
  Inter,
  JetBrains_Mono,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google"
import "../styles/index.css"
import "../styles/skins.css"
import "../styles/app-themes.css"
import "../styles/motion.css"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
})

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
})

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
})

/** Domain produksi milik sendiri (dibeli 2027); dipakai bila env tidak diset. */
const PRODUCTION_SITE_URL = "https://yas-hub.web.id"

export const viewport: Viewport = {
  themeColor: "#14b8a6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production" && process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : PRODUCTION_SITE_URL)
  ),
  title: {
    default: "Yas-Hub — Satu Hub, Banyak Dunia",
    template: "%s | Yas-Hub",
  },
  description:
    "Platform MultiApp & MiniApp modern, ringan, dan terpusat. Satu Hub, Banyak Dunia.",
  applicationName: "Yas-Hub",
  verification: {
    // Isi lewat env GOOGLE_SITE_VERIFICATION (kode dari Google Search Console),
    // atau tempel kodenya langsung di sini setelah verifikasi dimulai.
    google: process.env.GOOGLE_SITE_VERIFICATION || "2c4ff92b035ae899",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Yas-Hub",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
}

const APPEARANCE_BOOTSTRAP_SCRIPT = `(() => {
  const colorModes = ["light", "dark", "system"];
  const appThemes = {
    "anime-hub": "anime",
    esloader: "esloader",
    "file-converter": "converter",
    "pdf-tools": "pdf",
    "qr-generator": "qr",
    weather: "weather",
    shell: "shell",
  };

  let colorMode = "dark";

  try {
    const raw = localStorage.getItem("yas-hub-appearance");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && colorModes.includes(parsed.colorMode)) {
        colorMode = parsed.colorMode;
      }
    } else {
      const legacy = localStorage.getItem("theme");
      if (colorModes.includes(legacy)) colorMode = legacy;
    }
  } catch {
    // Fallback to defaults when storage is unavailable or malformed.
  }

  const root = document.documentElement;
  let isDark = colorMode === "dark";
  if (colorMode === "system") {
    try {
      isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {
      isDark = false;
    }
  }

  root.classList.remove("light", "dark");
  root.classList.add(isDark ? "dark" : "light");

  try {
    const match = /^\\/apps\\/([^/?#]+)/.exec(window.location.pathname);
    const slug = match ? decodeURIComponent(match[1]) : "";
    root.dataset.appTheme = appThemes[slug] || "hub";
  } catch {
    root.dataset.appTheme = "hub";
  }

  // Gaya animasi (lihat lib/theme/motion.ts). Diterapkan sebelum hidrasi agar
  // tidak ada perubahan mendadak setelah halaman tampil.
  const motionIds = ["halus", "cepat", "pegas", "lumer", "meluncur", "zoom", "angkat", "kilau", "tirai", "balik", "bara", "kalem"];
  let motion = "halus";
  try {
    const savedMotion = localStorage.getItem("yh.motion");
    if (motionIds.includes(savedMotion)) motion = savedMotion;
  } catch {
    // Abaikan: pakai bawaan.
  }
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) motion = "reduced";
  } catch {
    // Abaikan.
  }
  root.dataset.motion = motion;
})();`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (process.env.NEXT_PUBLIC_MAINTENANCE_MODE === "true") {
    return (
      <html lang="id">
        <body className="min-h-screen antialiased">
          <MaintenancePage />
        </body>
      </html>
    );
  }

  return (
    <html
      suppressHydrationWarning
      lang="id"
      data-app-theme="hub"
      className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} ${plusJakartaSans.variable} ${spaceGrotesk.variable} ${playfairDisplay.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased">
        <Script id="appearance-init" strategy="beforeInteractive">
          {APPEARANCE_BOOTSTRAP_SCRIPT}
        </Script>
        <DrawerState>{children}</DrawerState>
        <VisitTracker />
      </body>
    </html>
  )
}
