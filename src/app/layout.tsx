import type { Metadata } from "next"
import DrawerState from "@/components/DrawerState"
import Script from "next/script"
import { Geist, Geist_Mono } from "next/font/google"
import "../styles/index.css"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  title: {
    default: "Yas-Hub — Satu Hub, Banyak Dunia",
    template: "%s | Yas-Hub",
  },
  description:
    "Platform MultiApp & MiniApp modern, ringan, dan terpusat. Satu Hub, Banyak Dunia.",
  icons: {
    icon: "/favicon.ico",
  },
}

const APPEARANCE_BOOTSTRAP_SCRIPT = `(() => {
  const colorModes = ["light", "dark", "system"];
  const uiStyles = ["modern", "glass", "minimal", "bento", "gradient"];
  const legacyUiStyleMap = { aurora: "gradient", solid: "modern" };
  const accents = ["teal", "violet", "blue", "rose", "green"];
  const densities = ["compact", "comfortable", "spacious"];
  const motions = ["on", "reduced", "off"];

  let colorMode = "system";
  let uiStyle = "glass";
  let accent = "teal";
  let density = "comfortable";
  let motion = "on";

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
      }
    } else {
      const legacy = localStorage.getItem("theme");
      if (colorModes.includes(legacy)) colorMode = legacy;
    }
  } catch {
    // Fallback to defaults when storage is unavailable or malformed.
  }

  let isDark = colorMode === "dark";
  if (colorMode === "system") {
    try {
      isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {
      isDark = false;
    }
  }

  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(isDark ? "dark" : "light");
  root.dataset.uiStyle = uiStyle;
  root.dataset.accent = accent;
  root.dataset.density = density;
  root.dataset.motion = motion;
})();`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      suppressHydrationWarning
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <Script id="appearance-init" strategy="beforeInteractive">
          {APPEARANCE_BOOTSTRAP_SCRIPT}
        </Script>
      </head>
      <body
        className={`${geistSans.className} min-h-screen bg-[var(--yh-bg-primary)] text-[var(--yh-text-primary)] antialiased`}
        style={{
          backgroundImage: "var(--yh-gradient-canvas)",
          backgroundAttachment: "fixed",
        }}
      >
        <DrawerState>{children}</DrawerState>
      </body>
    </html>
  )
}
