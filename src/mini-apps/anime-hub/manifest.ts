import type { MiniApp } from "../types";

/**
 * Static manifest for AnimeHub. The canonical registry entry lives in
 * src/mini-apps/registry.ts; this object mirrors it for local reference.
 */
export const animeHubManifest: MiniApp = {
  id: "anime-hub",
  slug: "anime-hub",
  name: "AnimeHub",
  description:
    "Katalog anime dengan metadata AniList/Jikan dan pemutar YouTube resmi untuk judul yang sumbernya sudah diverifikasi.",
  category: "Media",
  implementationStatus: "implemented",
  availabilityStatus: "active",
  version: "1.0.0",
  icon: "🎬",
  authRequired: false,
  entryPoint: "anime-hub",
  tags: ["anime", "katalog", "streaming", "youtube", "anilist", "jikan"],
  permissions: ["storage:local", "storage:cloud"],
  changelog: [
    {
      version: "1.0.0",
      date: "2026-12-19",
      summary: "Rilis perdana AnimeHub: katalog metadata, cache lokal, katalog streaming terverifikasi, dan pemutar YouTube.",
      changes: [
        "Adapter metadata AniList GraphQL (utama) dan Jikan REST (cadangan).",
        "Cache localStorage dengan TTL 6-12 jam (default 8 jam).",
        "Katalog sumber resmi YouTube dengan validasi ID playlist/video; masih kosong hingga ada playlist terverifikasi.",
        "Pemutar YouTube IFrame API (playlist dan video tunggal) dengan error handling, pembatasan auto-next, dan cleanup.",
        "Watchlist, Favorit, dan riwayat tontonan memakai API /api/anime-hub/library (skema usulan belum dijalankan).",
      ],
    },
  ],
  sourceAttribution: {
    type: "in-house",
    name: "Metadata: AniList (https://anilist.co) dan Jikan (https://jikan.moe). Video: YouTube IFrame Player API resmi.",
  },
  author: "Yas-Hub Team",
  createdAt: "2026-12-19T00:00:00Z",
  updatedAt: "2026-12-19T00:00:00Z",
};
