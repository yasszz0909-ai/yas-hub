"use client";

import { useEffect, useState, useCallback } from "react";
import MiniAppShell from "@/mini-apps/shell/MiniAppShell";
import SearchBar from "./components/SearchBar";
import AnimeGrid from "./components/AnimeGrid";
import YouTubePlayer from "./components/YouTubePlayer";
import FallbackPlayer from "./components/FallbackPlayer";
import SourceStatus from "./components/SourceStatus";
import ErrorFallback from "./components/ErrorFallback";
import TitleMatchWarning from "./components/TitleMatchWarning";
import AdWarningBanner from "./components/AdWarningBanner";

type ViewMode = "list" | "detail";

interface AnimeItem {
  malId: number;
  titleRomaji: string;
  titleEnglish?: string;
  posterUrl?: string;
  score?: number;
  hasYoutube?: boolean;
}

interface DetailState {
  malId: number;
  titleRomaji: string;
  synopsis?: string;
  posterUrl?: string;
  score?: number;
  episodes?: number;
  status?: string;
  streamType: "youtube" | "fallback" | "unavailable" | "checking";
  videoId?: string;
  playlistId?: string;
  channel?: string;
  sourceId?: string;
  sourceTitle?: string;
  sourceSlug?: string;
  matchedViaNormalizedTitle?: boolean;
  error?: string;
}

export default function AnimeHub() {
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<AnimeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<DetailState | null>(null);
  const [matchedViaNormalizedTitle, setMatchedViaNormalizedTitle] = useState(false);

  const searchAnime = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    setItems([]);

    try {
      const res = await fetch(`/api/anime/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("Gagal mencari anime");
      const data = await res.json();

      const catalogItems: AnimeItem[] = (data.catalog ?? []).map((item: any) => ({
        malId: item.malId,
        titleRomaji: item.titleRomaji,
        titleEnglish: item.titleEnglish,
        posterUrl: item.posterUrl,
        score: item.score,
        hasYoutube: false, // akan diperiksa di detail
      }));

      setItems(catalogItems);
      setMatchedViaNormalizedTitle(Boolean(data.fallback?.matchedViaNormalizedTitle));

      if (data.fallback && catalogItems.length === 0) {
        setItems([
          {
            malId: data.fallback.malId,
            titleRomaji: data.fallback.titleRomaji,
            posterUrl: undefined,
            score: undefined,
            hasYoutube: false,
          },
        ]);
      }
    } catch {
      setError("Gagal memuat data anime. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  const openDetail = async (malId: number, titleRomaji: string) => {
    setLoading(true);
    setError(null);

    try {
      // Cek YouTube resmi dulu
      const streamRes = await fetch(
        `/api/anime/stream/${malId}?title=${encodeURIComponent(titleRomaji)}`
      );
      if (!streamRes.ok) throw new Error("Gagal memuat sumber stream");
      const streamData = await streamRes.json();
      const stream = streamData.data;

      // Ambil detail katalog
      const detailRes = await fetch(`/api/anime/catalog/${malId}`);
      if (!detailRes.ok) throw new Error("Gagal memuat detail anime");
      const detailData = await detailRes.json();
      const catalog = detailData.data;

      setDetail({
        malId,
        titleRomaji: catalog?.titleRomaji || titleRomaji,
        synopsis: catalog?.synopsis,
        posterUrl: catalog?.posterUrl,
        score: catalog?.score,
        episodes: catalog?.episodes,
        status: catalog?.status,
        streamType: stream?.type ?? "unavailable",
        videoId: stream?.videoId,
        playlistId: stream?.playlistId,
        channel: stream?.channel,
        sourceId: stream?.sourceId,
        sourceTitle: stream?.sourceTitle,
        sourceSlug: stream?.sourceSlug,
        matchedViaNormalizedTitle: stream?.matchedViaNormalizedTitle,
      });

      setViewMode("detail");
    } catch {
      setError("Gagal memuat detail anime. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    setViewMode("list");
    setDetail(null);
    setError(null);
  };

  if (viewMode === "list") {
    return (
      <MiniAppShell
        title="AnimeHub"
        description="Katalog anime sub Indo dengan arsitektur hybrid 3 lapisan."
        category="Entertainment"
        version="1.0.0"
        backHref="/apps"
      >
        <SearchBar onSearch={searchAnime} />

        {matchedViaNormalizedTitle && (
          <TitleMatchWarning matchedViaNormalizedTitle />
        )}

        {error && <ErrorFallback message={error} onRetry={() => setQuery(query)} />}

        {!error && !loading && items.length === 0 && query && (
          <div className="text-center py-8 text-[var(--yh-text-secondary)]">
            Tidak ada anime yang cocok dengan "{query}".
          </div>
        )}

        {!error && !loading && items.length > 0 && (
          <AnimeGrid
            items={items}
            emptyMessage="Tidak ada anime yang ditemukan."
          />
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <p className="text-[var(--yh-text-secondary)]">Memuat...</p>
          </div>
        )}
      </MiniAppShell>
    );
  }

  // Detail view
  if (!detail) {
    return <ErrorFallback message="Detail anime tidak tersedia." onRetry={goBack} />;
  }

  return (
    <MiniAppShell
      title={detail.titleRomaji}
      description={detail.synopsis || "Tidak ada sinopsis tersedia."}
      category="Entertainment"
      version="1.0.0"
      backHref="/apps/anime-hub"
      backLabel="Katalog Anime"
    >
      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-4 flex flex-col gap-4">
          {detail.posterUrl && (
            <div className="aspect-[2/3] rounded-[var(--yh-radius-card)] overflow-hidden border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]">
              <img
                src={detail.posterUrl}
                alt={detail.titleRomaji}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex items-center gap-2">
            <SourceStatus status={detail.streamType} />
            {detail.streamType === "fallback" && (
              <span className="text-xs text-[var(--yh-text-muted)]">
                {detail.matchedViaNormalizedTitle ? "(judul disesuaikan)" : ""}
              </span>
            )}
          </div>
          {detail.episodes && (
            <p className="text-sm text-[var(--yh-text-secondary)]">
              {detail.episodes} episode
            </p>
          )}
          {detail.status && (
            <p className="text-sm text-[var(--yh-text-secondary)]">
              Status: {detail.status}
            </p>
          )}
        </div>

        <div className="md:col-span-8 space-y-4">
          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)]">
            {detail.streamType === "youtube" && (
              <>
                <YouTubePlayer
                  videoId={detail.videoId}
                  playlistId={detail.playlistId}
                  channel={detail.channel}
                />
              </>
            )}
            {detail.streamType === "fallback" && (
              <>
                <AdWarningBanner />
                <FallbackPlayer
                  sourceId={detail.sourceId}
                  sourceTitle={detail.sourceTitle}
                  sourceSlug={detail.sourceSlug}
                />
              </>
            )}
            {detail.streamType === "unavailable" && (
              <ErrorFallback
                message="Tidak tersedia di sumber mana pun."
                onRetry={goBack}
              />
            )}
            {detail.streamType === "checking" && (
              <div className="flex flex-col items-center justify-center py-12">
                <p className="text-[var(--yh-text-secondary)]">Memeriksa sumber...</p>
              </div>
            )}
          </div>

          <div className="rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-card)] p-4 shadow-[var(--yh-shadow-card)]">
            <h3 className="font-semibold text-[var(--yh-text-primary)] mb-2">
              Sinopsis
            </h3>
            <p className="text-[var(--yh-text-secondary)]">
              {detail.synopsis || "Tidak ada sinopsis tersedia."}
            </p>
          </div>
        </div>
      </div>
    </MiniAppShell>
  );
}
