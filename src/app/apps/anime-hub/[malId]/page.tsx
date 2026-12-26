import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { isSupabaseConfigured } from "@/lib/supabase/client"
import { createClient } from "@/lib/supabase/server"
import { isSupabaseSchemaMissingError } from "@/lib/api-utils"
import MiniAppShell from "@/mini-apps/shell/MiniAppShell"
import MiniAppControls from "@/components/mini-apps/MiniAppControls"
import PermissionGate from "@/components/mini-apps/PermissionGate"
import MiniAppChangelog from "@/components/mini-apps/MiniAppChangelog"
import { getDynamicMiniAppBySlug } from "@/mini-apps/dynamic-registry"
import { getYoutubeMappingByMalId, getYoutubeEmbedUrl } from "@/lib/anime/youtube"
import { getCatalogDetailFromCache } from "@/lib/anime/catalog"

interface CatalogItem {
  malId: number
  titleRomaji: string
  titleEnglish?: string
  titleIndonesian?: string
  synopsis?: string
  episodes?: number
  status?: string
  season?: string
  year?: number
  score?: number
  posterUrl?: string
  posterUrlSmall?: string
  posterUrlLarge?: string
  genres: string[]
  studios: string[]
  source: string
}

interface YoutubeMapping {
  malId: number
  channel: string
  playlistId?: string
  videoId?: string
  episodeNumber?: number
  isOfficial: boolean
  verifiedAt: string
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ malId: string }>
}): Promise<Metadata> {
  const { malId } = await params
  const id = Number(malId)

  if (!id || id <= 0) {
    return {
      title: "Anime Tidak Ditemukan",
      description: "ID anime tidak valid.",
    }
  }

  const catalog = await getCatalogDetailFromCache(id)
  const title = catalog.data?.titleRomaji || "Anime"

  return {
    title: title,
    description: catalog.data?.synopsis || `Detail anime ${title}`,
    openGraph: {
      title: `${title} — AnimeHub`,
      description: catalog.data?.synopsis || `Detail anime ${title}`,
      type: "website",
      siteName: "Yas-Hub",
    },
  }
}

export default async function AnimeDetailPage({
  params,
}: {
  params: Promise<{ malId: string }>
}) {
  const { malId } = await params
  const id = Number(malId)

  if (!id || id <= 0) {
    notFound()
  }

  const app = await getDynamicMiniAppBySlug("anime-hub")

  if (!app || app.implementationStatus === "planned") {
    notFound()
  }

  const allowedDirectAccess = ["active", "hidden"]
  if (!allowedDirectAccess.includes(app.availabilityStatus)) {
    notFound()
  }

  if (app.authRequired) {
    if (!isSupabaseConfigured()) {
      redirect(`/login?next=/apps/anime-hub/${malId}`)
    }
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      redirect(`/login?next=/apps/anime-hub/${malId}`)
    }
  }

  // Ambil detail katalog
  const catalogResult = await getCatalogDetailFromCache(id)

  if (!catalogResult.schemaReady) {
    return (
      <MiniAppShell
        title="AnimeHub"
        description="Tabel katalog anime belum tersedia."
        category="Entertainment"
        version="1.0.0"
        backHref="/apps/anime-hub"
        backLabel="Katalog Anime"
        error="Tabel anime_hub_catalog belum tersedia. Jalankan supabase/migrations/20261227_020_anime_hub.sql."
      >
        {null}
      </MiniAppShell>
    )
  }

  const catalog = catalogResult.data

  if (!catalog) {
    notFound()
  }

  // Ambil pemetaan YouTube
  const youtubeResult = await getYoutubeMappingByMalId(id)
  const youtubeMapping: YoutubeMapping | null = youtubeResult.data
  const embedUrl = youtubeMapping
    ? getYoutubeEmbedUrl(
        youtubeMapping.channel as "muse_id" | "ani_one_id",
        youtubeMapping.playlistId,
        youtubeMapping.videoId
      )
    : undefined

  return (
    <MiniAppShell
      title={catalog.titleRomaji}
      description={catalog.synopsis || "Tidak ada sinopsis tersedia."}
      category="Entertainment"
      version="1.0.0"
      backHref="/apps/anime-hub"
      backLabel="Katalog Anime"
      wide
    >
      <MiniAppControls
        miniAppId={app.id}
        miniAppName={app.name}
        latestVersion={app.version}
      />

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-4 flex flex-col gap-4">
          {catalog.posterUrl && (
            <div className="aspect-[2/3] rounded-[var(--yh-radius-card)] overflow-hidden border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]">
              <img
                src={catalog.posterUrl}
                alt={catalog.titleRomaji}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex items-center gap-2">
            {youtubeMapping ? (
              <span className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-pill)] px-2.5 py-0.5 text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                Resmi YouTube
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-[var(--yh-radius-pill)] px-2.5 py-0.5 text-xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-amber-500"
                  aria-hidden="true"
                />
                Sumber Cadangan
              </span>
            )}
          </div>
          {catalog.episodes && (
            <p className="text-sm text-[var(--yh-text-secondary)]">
              {catalog.episodes} episode
            </p>
          )}
          {catalog.status && (
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Status: {catalog.status}
            </p>
          )}
          {catalog.score && (
            <p className="text-sm text-[var(--yh-text-secondary)]">
              <span aria-hidden="true">★</span> {catalog.score.toFixed(1)}
            </p>
          )}
          {catalog.genres.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {catalog.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-[var(--yh-radius-pill)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-2 py-1 text-xs text-[var(--yh-text-secondary)]"
                >
                  {genre}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-8 space-y-4">
          {embedUrl ? (
            <div
              className="w-full aspect-video rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-black overflow-hidden shadow-[var(--yh-shadow-card)]"
            >
              <iframe
                src={embedUrl}
                title="Pemutar YouTube Resmi"
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>
          ) : (
            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)] text-center">
              <p className="text-[var(--yh-text-secondary)]">
                Tidak tersedia di YouTube resmi. Coba cari lagi dari katalog
                utama untuk mencoba sumber cadangan.
              </p>
            </div>
          )}

          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)]">
            <h3 className="font-semibold text-[var(--yh-text-primary)] mb-2">
              Sinopsis
            </h3>
            <p className="text-[var(--yh-text-secondary)]">
              {catalog.synopsis || "Tidak ada sinopsis tersedia."}
            </p>
          </div>

          {catalog.studios.length > 0 && (
            <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)]">
              <h3 className="font-semibold text-[var(--yh-text-primary)] mb-2">
                Studio
              </h3>
              <p className="text-[var(--yh-text-secondary)]">
                {catalog.studios.join(", ")}
              </p>
            </div>
          )}
        </div>
      </div>

      <PermissionGate
        miniAppId={app.id}
        declaredPermissions={app.permissions ?? []}
      />
      <MiniAppChangelog
        version={app.version}
        changelog={app.changelog}
        sourceAttribution={app.sourceAttribution}
      />
    </MiniAppShell>
  )
}
