import type { Metadata, Viewport } from "next"
import DrawerState from "@/components/DrawerState"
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

export const viewport: Viewport = {
  themeColor: "#14b8a6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  ),
  title: {
    default: "Yas-Hub — Satu Hub, Banyak Dunia",
    template: "%s | Yas-Hub",
  },
  description:
    "Platform MultiApp & MiniApp modern, ringan, dan terpusat. Satu Hub, Banyak Dunia.",
  applicationName: "Yas-Hub",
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
  const uiStyles = ["modern", "glass", "minimal", "bento", "gradient"];
  const legacyUiStyleMap = { aurora: "gradient", solid: "modern" };
  const accents = ["teal", "violet", "blue", "rose", "green"];
  const densities = ["compact", "comfortable", "spacious"];
  const motions = ["on", "reduced", "off"];
  const radii = ["sharp", "rounded", "pill"];
  const backgrounds = ["default", "subtle", "plain"];
  const skinColorSchemes = {
    clean: "light",
    glass: "dark",
    brutal: "light",
    neumorph: "light",
    editorial: "light",
    terminal: "dark",
  };

  let colorMode = "system";
  let uiStyle = "glass";
  let accent = "teal";
  let density = "comfortable";
  let motion = "on";
  let radius = "rounded";
  let bg = "default";
  let skin = "glass";

  try {
    const raw = localStorage.getItem("yas-hub-appearance");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (colorModes.includes(parsed.colorMode)) colorMode = parsed.colorMode;
        if (uiStyles.includes(parsed.uiStyle)) {
          uiStyle = parsed.uiStyle;
        } else if (typeof parsed.uiStyle === "string" && legacyUiStyleMap[parsed.uiStyle]) {
          uiStyle = legacyUiStyleMap[parsed.uiStyle];
        }
        if (accents.includes(parsed.accentColor)) accent = parsed.accentColor;
        if (densities.includes(parsed.density)) density = parsed.density;
        if (motions.includes(parsed.animation)) motion = parsed.animation;
        if (radii.includes(parsed.borderRadius)) radius = parsed.borderRadius;
        if (backgrounds.includes(parsed.backgroundStyle)) bg = parsed.backgroundStyle;
      }
    } else {
      const legacy = localStorage.getItem("theme");
      if (colorModes.includes(legacy)) colorMode = legacy;
    }

    const storedSkin = localStorage.getItem("yh-skin");
    if (storedSkin === "custom") {
      skin = "";
    } else if (storedSkin && Object.prototype.hasOwnProperty.call(skinColorSchemes, storedSkin)) {
      skin = storedSkin;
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

  if (skin && skinColorSchemes[skin]) {
    root.dataset.skin = skin;
    root.classList.remove("light", "dark");
    root.classList.add(skinColorSchemes[skin]);
  } else {
    root.removeAttribute("data-skin");
    root.classList.remove("light", "dark");
    root.classList.add(isDark ? "dark" : "light");
  }
  root.dataset.uiStyle = uiStyle;
  root.dataset.accent = accent;
  root.dataset.density = density;
  root.dataset.motion = motion;
  root.dataset.radius = radius;
  root.dataset.bg = bg;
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
      data-skin="glass"
      className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} ${plusJakartaSans.variable} ${spaceGrotesk.variable} ${playfairDisplay.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased">
        <Script id="appearance-init" strategy="beforeInteractive">
          {APPEARANCE_BOOTSTRAP_SCRIPT}
        </Script>
        <DrawerState>{children}</DrawerState>
      </body>
    </html>
  )
}
