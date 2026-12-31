import type { ReactNode, SVGProps } from "react";

/**
 * Ikonografi Yas Hub.
 * Grid 24, stroke 1.75, ujung bulat, hanya memakai `currentColor` supaya
 * ikut warna teks/tema. Detail dikurangi agar tetap tajam di 16 px.
 */

export interface AppIconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  size?: number;
}

function Glyph({
  size = 24,
  children,
  ...rest
}: AppIconProps & { children: ReactNode }) {
  const labelled = Boolean(rest["aria-label"]);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      aria-hidden={labelled ? undefined : true}
      {...rest}
    >
      {children}
    </svg>
  );
}

export function AnimeHubIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <rect x="3.25" y="4.25" width="17.5" height="15.5" rx="4.25" />
      <path d="M10.4 9.2v5.6l4.9-2.8-4.9-2.8Z" />
      <path d="M3.6 9.4c1.9-.2 2.9-1.2 3.1-3.1" />
      <path d="M20.4 14.6c-1.9.2-2.9 1.2-3.1 3.1" />
    </Glyph>
  );
}

export function EsLoaderIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 3.75v8.5" />
      <path d="m8.5 9 3.5 3.5L15.5 9" />
      <path d="M4.75 16.25v2.25a1.75 1.75 0 0 0 1.75 1.75h11a1.75 1.75 0 0 0 1.75-1.75v-2.25" />
    </Glyph>
  );
}

export function FileConverterIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <path d="M4.75 12a7.25 7.25 0 0 1 12.3-5.2l2.2 2.1" />
      <path d="M19.4 4.4v4.4h-4.3" />
      <path d="M19.25 12a7.25 7.25 0 0 1-12.3 5.2l-2.2-2.1" />
      <path d="M4.6 19.6v-4.4h4.3" />
    </Glyph>
  );
}

export function PdfToolsIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <path d="M6.75 3.75h6.5L17.25 8v12.25H6.75a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="M13.25 3.75V8h4" />
      <path d="M8.5 12.25h5.75" />
      <path d="M8.5 15.5h3.25" />
    </Glyph>
  );
}

export function QrGeneratorIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <rect x="3.75" y="3.75" width="6" height="6" rx="1.25" />
      <rect x="14.25" y="3.75" width="6" height="6" rx="1.25" />
      <rect x="3.75" y="14.25" width="6" height="6" rx="1.25" />
      <path d="M14.5 14.25h2.5v2.5h-2.5z" />
      <path d="M20.25 17.4v2.85H17.4" />
      <path d="M6.9 6.9h1.7v1.7H6.9zM17.4 6.9h1.7v1.7h-1.7zM6.9 17.4h1.7v1.7H6.9z" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function WeatherIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <circle cx="16.25" cy="7.75" r="3" />
      <path d="M16.25 3.15v-.4M20.35 4.05l.28-.28M21.05 8.2h.4" />
      <path d="M6.9 18.75h9.35a3.15 3.15 0 0 0 .35-6.28 4.85 4.85 0 0 0-9.28 1.24 2.55 2.55 0 0 0-.42 5.04Z" />
    </Glyph>
  );
}

export function AiToolsIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9L12 3.5Z" />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
      <path d="M5.5 16.5v3M4 18h3" />
    </Glyph>
  );
}

export function VidMakerIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="M10 9.5l4.5 2.5L10 14.5v-5Z" />
      <path d="M3.5 9h17" />
    </Glyph>
  );
}

export function GenericAppIcon(props: AppIconProps) {
  return (
    <Glyph {...props}>
      <rect x="3.75" y="3.75" width="7" height="7" rx="1.75" />
      <rect x="13.25" y="3.75" width="7" height="7" rx="1.75" />
      <rect x="3.75" y="13.25" width="7" height="7" rx="1.75" />
      <path d="M16.75 13.5v6.5M13.5 16.75H20" />
    </Glyph>
  );
}

export const APP_ICON_COMPONENTS = {
  "ai-tools": AiToolsIcon,
  "anime-hub": AnimeHubIcon,
  "vid-maker": VidMakerIcon,
  esloader: EsLoaderIcon,
  "file-converter": FileConverterIcon,
  "pdf-tools": PdfToolsIcon,
  "qr-generator": QrGeneratorIcon,
  weather: WeatherIcon,
} as const;

export type AppIconKey = keyof typeof APP_ICON_COMPONENTS;

const KEY_LOOKUP: Record<string, AppIconKey> = {
  "ai-tools": "ai-tools",
  aitools: "ai-tools",
  "anime-hub": "anime-hub",
  animehub: "anime-hub",
  "vid-maker": "vid-maker",
  vidmaker: "vid-maker",
  esloader: "esloader",
  "es-loader": "esloader",
  "file-converter": "file-converter",
  "pdf-tools": "pdf-tools",
  "qr-generator": "qr-generator",
  weather: "weather",
  cuaca: "weather",
};

/**
 * Render ikon aplikasi dari kunci (`iconKey`) atau nama manifest.
 * Nilai emoji lama tidak pernah dirender: semua jatuh ke ikon garis generik.
 */
export function AppIcon({
  name,
  size = 24,
  ...rest
}: AppIconProps & { name?: string | null }) {
  const raw = (name ?? "").trim();
  const key = KEY_LOOKUP[raw.toLowerCase()];
  if (key) {
    const Component = APP_ICON_COMPONENTS[key];
    return <Component size={size} {...rest} />;
  }
  return <GenericAppIcon size={size} {...rest} />;
}
