import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Yas-Hub — Satu Hub, Banyak Dunia",
    short_name: "Yas-Hub",
    description:
      "Platform MultiApp & MiniApp modern, ringan, dan terpusat. Satu Hub, Banyak Dunia.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0b1126",
    theme_color: "#14b8a6",
    lang: "id",
    categories: ["productivity", "utilities", "social"],
    icons: [
      {
        src: "/pwa-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "AnimeHub",
        short_name: "AnimeHub",
        url: "/apps/anime-hub",
      },
      {
        name: "Notifikasi",
        short_name: "Notifikasi",
        url: "/notifikasi",
      },
      {
        name: "Jelajahi MiniApp",
        short_name: "MiniApp",
        url: "/apps",
      },
      {
        name: "Yas-Hub Stories",
        short_name: "Stories",
        url: "/stories",
      },
      {
        name: "Pengumuman",
        short_name: "Info",
        url: "/pengumuman",
      },
      {
        name: "Changelog",
        short_name: "Changelog",
        url: "/changelog",
      },
    ],
  };
}
